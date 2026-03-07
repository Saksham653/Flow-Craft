// app/api/pipeline/run/route.ts
// Core pipeline execution endpoint — handles single stage runs with context chaining

import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";

export const dynamic = "force-dynamic";
import { groqComplete, GroqRateLimitError, GROQ_MODELS } from "@/lib/groq";
import { buildPrompt, getTemplate, getPersona } from "@/lib/pipeline";
import { prisma } from "@/lib/prisma";
import { checkCredits, consumeCredit, getOrCreateUser } from "@/lib/credits";

// ─── Request validation schema ─────────────────────────────────────────────

const RunStageSchema = z.object({
  pipelineId: z.string().nullable().optional(),
  templateId: z.string().min(1),
  personaId: z.string().min(1),
  input: z.string().min(10).max(2000),
  stageIndex: z.number().int().min(0).max(4),
  previousOutput: z.string().nullable().optional(),
});

// ─── POST /api/pipeline/run ────────────────────────────────────────────────

export async function POST(req: Request) {
  try {
    // ── Auth ──────────────────────────────────────────────────────────────
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // ── Parse & validate body ─────────────────────────────────────────────
    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = RunStageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { pipelineId, templateId, personaId, input, stageIndex, previousOutput } =
      parsed.data;

    // ── Validate template and persona ─────────────────────────────────────
    const template = getTemplate(templateId);
    const persona = getPersona(personaId);

    if (!template) {
      return NextResponse.json({ error: `Invalid templateId: ${templateId}` }, { status: 400 });
    }
    if (!persona) {
      return NextResponse.json({ error: `Invalid personaId: ${personaId}` }, { status: 400 });
    }
    if (stageIndex >= template.stages.length) {
      return NextResponse.json({ error: "stageIndex out of range" }, { status: 400 });
    }

    const stage = template.stages[stageIndex];

    // ── Credit check (only on first stage of a new pipeline) ──────────────
    if (stageIndex === 0 && !pipelineId) {
      const canRun = await checkCredits();
      if (!canRun) {
        return NextResponse.json(
          { error: "No credits remaining. Upgrade to Pro for unlimited pipelines." },
          { status: 403 }
        );
      }
    }

    // ── Get or create the pipeline record ─────────────────────────────────
    const user = await getOrCreateUser();
    let activePipelineId = pipelineId;

    if (!activePipelineId) {
      const newPipeline = await prisma.pipeline.create({
        data: {
          userId: user.id,
          templateId,
          personaId,
          input,
          title: `${template.name} — ${input.slice(0, 60)}${input.length > 60 ? "…" : ""}`,
        },
      });
      activePipelineId = newPipeline.id;

      // Consume credit when creating a new pipeline
      await consumeCredit();
    }

    // ── Build chained prompt ──────────────────────────────────────────────
    const prompt = buildPrompt(stage.id, input, persona, previousOutput ?? null);

    // ── Call Groq ─────────────────────────────────────────────────────────
    const groqResponse = await groqComplete(prompt, {
      model: GROQ_MODELS.default,
      maxTokens: 1500,
      temperature: 0.72,
    });

    const { content: output, usage } = groqResponse;

    // ── Persist stage output to DB ────────────────────────────────────────
    await prisma.pipelineStage.upsert({
      where: {
        pipelineId_stageId: {
          pipelineId: activePipelineId,
          stageId: stage.id,
        },
      },
      update: {
        output,
        tokens: usage.totalTokens,
        durationMs: usage.durationMs,
      },
      create: {
        pipelineId: activePipelineId,
        stageId: stage.id,
        stageName: stage.name,
        stageIndex,
        output,
        tokens: usage.totalTokens,
        durationMs: usage.durationMs,
      },
    });

    // ── Update pipeline total tokens ──────────────────────────────────────
    await prisma.pipeline.update({
      where: { id: activePipelineId },
      data: { totalTokens: { increment: usage.totalTokens } },
    });

    // ── Return response ───────────────────────────────────────────────────
    return NextResponse.json({
      pipelineId: activePipelineId,
      stageId: stage.id,
      stageName: stage.name,
      output,
      usage: {
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        totalTokens: usage.totalTokens,
        durationMs: usage.durationMs,
      },
    });

  } catch (error: any) {
    // Handle rate limit specifically
    if (error instanceof GroqRateLimitError) {
      return NextResponse.json({ error: error.message }, { status: 429 });
    }

    console.error("[PIPELINE_RUN]", error);
    return NextResponse.json(
      {
        error: "Internal server error. Please try again.",
        details: error.message || String(error),
        stack: process.env.NODE_ENV === "development" ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}
