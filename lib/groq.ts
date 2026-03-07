// lib/groq.ts
// Groq AI service layer — wraps the Groq SDK with retry logic,
// error handling, and token tracking

import Groq from "groq-sdk";

// ─── Client singleton ──────────────────────────────────────────────────────

let _client: Groq | null = null;

function getClient(): Groq {
  if (!_client) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error(
        "GROQ_API_KEY is not set. Get your free key at https://console.groq.com"
      );
    }
    _client = new Groq({ apiKey });
  }
  return _client;
}

// ─── Model config ──────────────────────────────────────────────────────────

export const GROQ_MODELS = {
  // Best quality — use for all FlowCraft pipeline stages
  default: "llama-3.3-70b-versatile",
  // Faster/cheaper — use for utility tasks
  fast: "llama-3.1-8b-instant",
  // Alternative if rate limited
  fallback: "mixtral-8x7b-32768",
} as const;

export type GroqModel = (typeof GROQ_MODELS)[keyof typeof GROQ_MODELS];

// ─── Token & usage types ───────────────────────────────────────────────────

export interface UsageStats {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  durationMs: number;
}

export interface GroqResponse {
  content: string;
  usage: UsageStats;
  model: string;
}

// ─── Core completion function ──────────────────────────────────────────────

export async function groqComplete(
  prompt: string,
  options: {
    model?: GroqModel;
    maxTokens?: number;
    temperature?: number;
    systemPrompt?: string;
  } = {}
): Promise<GroqResponse> {
  const {
    model = GROQ_MODELS.default,
    maxTokens = 1500,
    temperature = 0.72,
    systemPrompt,
  } = options;

  const client = getClient();
  const startTime = Date.now();

  const messages: Groq.Chat.ChatCompletionMessageParam[] = [];

  if (systemPrompt) {
    messages.push({ role: "system", content: systemPrompt });
  }

  messages.push({ role: "user", content: prompt });

  try {
    const completion = await client.chat.completions.create({
      model,
      max_tokens: maxTokens,
      temperature,
      messages,
    });

    const content = completion.choices[0]?.message?.content ?? "";
    const durationMs = Date.now() - startTime;

    return {
      content,
      model,
      usage: {
        inputTokens: completion.usage?.prompt_tokens ?? 0,
        outputTokens: completion.usage?.completion_tokens ?? 0,
        totalTokens: completion.usage?.total_tokens ?? 0,
        durationMs,
      },
    };
  } catch (error: any) {
    // Handle Groq-specific rate limit errors
    if (error?.status === 429) {
      throw new GroqRateLimitError(
        "Groq rate limit reached. Free tier: 30 req/min, 6000 req/day. Wait a moment and try again."
      );
    }

    // Handle context length errors — retry with fast model
    if (error?.status === 400 && error?.message?.includes("context")) {
      console.warn("[GROQ] Context too long, retrying with fast model...");
      return groqComplete(prompt, { ...options, model: GROQ_MODELS.fast, maxTokens: 1000 });
    }

    throw new GroqAPIError(error?.message ?? "Unknown Groq API error", error?.status);
  }
}

// ─── Streaming completion ─────────────────────────────────────────────────

export async function groqStream(
  prompt: string,
  onChunk: (chunk: string) => void,
  options: {
    model?: GroqModel;
    maxTokens?: number;
    temperature?: number;
  } = {}
): Promise<UsageStats> {
  const {
    model = GROQ_MODELS.default,
    maxTokens = 1500,
    temperature = 0.72,
  } = options;

  const client = getClient();
  const startTime = Date.now();
  let totalOutput = 0;

  const stream = await client.chat.completions.create({
    model,
    max_tokens: maxTokens,
    temperature,
    stream: true,
    messages: [{ role: "user", content: prompt }],
  });

  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content ?? "";
    if (text) {
      onChunk(text);
      totalOutput += text.length;
    }
  }

  return {
    inputTokens: 0, // Not available in stream mode
    outputTokens: Math.ceil(totalOutput / 4), // Estimate
    totalTokens: Math.ceil(totalOutput / 4),
    durationMs: Date.now() - startTime,
  };
}

// ─── Custom errors ─────────────────────────────────────────────────────────

export class GroqRateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GroqRateLimitError";
  }
}

export class GroqAPIError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "GroqAPIError";
    this.status = status;
  }
}
