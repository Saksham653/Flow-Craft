// lib/pipeline.ts
// Core pipeline definitions: templates, personas, and the prompt engine

export type PersonaId = "marketer" | "journalist" | "techwriter" | "storyteller" | "executive";
export type TemplateId = "blog" | "product" | "technical" | "email";

export interface Persona {
  id: PersonaId;
  name: string;
  role: string;
  style: string;
  emoji: string;
  color: string;
  hint: string;
}

export interface PipelineStage {
  id: string;
  name: string;
  icon: string;
  desc: string;
}

export interface Template {
  id: TemplateId;
  name: string;
  emoji: string;
  description: string;
  color: string;
  stages: PipelineStage[];
}

// ─── Personas ──────────────────────────────────────────────────────────────

export const PERSONAS: Persona[] = [
  {
    id: "marketer",
    name: "Alex Chen",
    role: "Growth Marketer",
    style: "punchy, conversion-focused prose with bold claims backed by logic. Uses power words, creates urgency, speaks directly to pain points.",
    emoji: "🎯",
    color: "#f5a623",
    hint: "Converts readers into action-takers",
  },
  {
    id: "journalist",
    name: "Morgan Reed",
    role: "Investigative Journalist",
    style: "crisp, narrative-driven prose that builds tension, uses specific data, and delivers insight with journalistic objectivity.",
    emoji: "📰",
    color: "#5b63e8",
    hint: "Tells the story people actually read",
  },
  {
    id: "techwriter",
    name: "Sam Park",
    role: "Technical Writer",
    style: "clear, precise, developer-friendly prose. Respects reader intelligence, uses concrete examples, avoids hand-wavy explanations.",
    emoji: "⚙️",
    color: "#10b981",
    hint: "Makes complex things beautifully simple",
  },
  {
    id: "storyteller",
    name: "River Walsh",
    role: "Brand Storyteller",
    style: "vivid, emotionally resonant prose. Builds scenes, uses sensory detail, creates character and stakes around products and ideas.",
    emoji: "✨",
    color: "#ec4899",
    hint: "Turns products into experiences",
  },
  {
    id: "executive",
    name: "Jordan Cole",
    role: "Executive Advisor",
    style: "authoritative, concise, executive-level prose. No filler, no fluff. Every sentence earns its place. Speaks to strategy and outcomes.",
    emoji: "💼",
    color: "#94a3b8",
    hint: "Speaks to decision-makers with precision",
  },
];

// ─── Templates ─────────────────────────────────────────────────────────────

export const TEMPLATES: Template[] = [
  {
    id: "blog",
    name: "Blog Post Pipeline",
    emoji: "✍️",
    description: "From raw idea to polished, SEO-ready article",
    color: "#5b63e8",
    stages: [
      { id: "blog-brief",   name: "Research Brief",  icon: "01", desc: "Define angles, audience & thesis" },
      { id: "blog-outline", name: "Article Outline", icon: "02", desc: "Structure the narrative arc" },
      { id: "blog-draft",   name: "Full Draft",       icon: "03", desc: "Write the complete article" },
      { id: "blog-polish",  name: "Polished Final",   icon: "04", desc: "Refine every sentence" },
      { id: "blog-meta",    name: "SEO & Social",     icon: "05", desc: "Title, meta & social captions" },
    ],
  },
  {
    id: "product",
    name: "Product Launch Kit",
    emoji: "🚀",
    description: "Full go-to-market content from one brief",
    color: "#f5a623",
    stages: [
      { id: "product-value",    name: "Value Proposition", icon: "01", desc: "The core promise" },
      { id: "product-features", name: "Feature Messaging",  icon: "02", desc: "Benefit-first copy" },
      { id: "product-taglines", name: "Tagline Variants",   icon: "03", desc: "10 headline options" },
      { id: "product-email",    name: "Launch Email",        icon: "04", desc: "Announcement copy" },
      { id: "product-social",   name: "Social Campaign",     icon: "05", desc: "LinkedIn 5-post sequence" },
    ],
  },
  {
    id: "technical",
    name: "Technical Documentation",
    emoji: "⚙️",
    description: "From concept to complete developer docs",
    color: "#10b981",
    stages: [
      { id: "tech-overview",    name: "Product Overview",  icon: "01", desc: "What it is & who it's for" },
      { id: "tech-arch",        name: "Architecture Guide", icon: "02", desc: "System design & data flow" },
      { id: "tech-quickstart",  name: "Quick Start",        icon: "03", desc: "Install, configure, run" },
      { id: "tech-api",         name: "API Reference",      icon: "04", desc: "Endpoints & schema" },
      { id: "tech-faq",         name: "FAQ & Troubleshoot", icon: "05", desc: "Common issues & answers" },
    ],
  },
  {
    id: "email",
    name: "Email Campaign Series",
    emoji: "📧",
    description: "Full nurture sequence from one campaign brief",
    color: "#ec4899",
    stages: [
      { id: "email-strategy", name: "Campaign Strategy", icon: "01", desc: "Goal, arc & sequence plan" },
      { id: "email-subjects", name: "Subject Line Lab",   icon: "02", desc: "18 variants + analysis" },
      { id: "email-email1",   name: "Email 1: Hook",      icon: "03", desc: "Welcome & intrigue" },
      { id: "email-email2",   name: "Email 2: Value",     icon: "04", desc: "Trust-building content" },
      { id: "email-email3",   name: "Email 3: Convert",   icon: "05", desc: "The offer email" },
    ],
  },
];

// ─── Prompt Engine ─────────────────────────────────────────────────────────

export function buildPrompt(
  stageId: string,
  input: string,
  persona: Persona,
  previousOutput: string | null
): string {
  const base = `You are ${persona.name}, a ${persona.role}. Your writing style: ${persona.style}\n\nOriginal topic/brief: "${input}"\n\n`;
  const prev = previousOutput
    ? `Previous stage output:\n---\n${previousOutput}\n---\n\n`
    : "";

  const prompts: Record<string, string> = {
    // ── Blog Pipeline ───────────────────────────────────────────────────────
    "blog-brief": `${base}Create a detailed research brief for a blog post on the above topic. Cover: key angles to explore, target reader profile, 3 compelling arguments, what makes this genuinely interesting, and the emotional core of the story. Be specific, not generic. Max 280 words.`,

    "blog-outline": `${base}${prev}Using the research brief above, create a detailed blog post outline. Include: a magnetic H1 headline, 4-5 H2 sections with 2-3 bullet points each showing key points per section. Make the structure surprising yet logical. Aim for ~200 words.`,

    "blog-draft": `${base}${prev}Write a complete, engaging blog post draft based on the outline. Open with a hook that earns the reader's attention in the first sentence. Write in your natural style. Aim for ~600 words. Do not include the headline — start directly with the opening paragraph.`,

    "blog-polish": `${base}${prev}Polish and refine the draft above. Improve: the opening hook, sentence rhythm, word precision, paragraph transitions, and closing punch. Cut anything that doesn't earn its place. Return only the improved full article with no commentary.`,

    "blog-meta": `${base}${prev}Based on the article above, generate:\n1) An irresistible SEO title (max 62 chars) with the keyword near the front.\n2) A meta description (max 158 chars) with a clear value promise.\n3) 6 target keywords sorted by priority.\n4) Three social captions: Twitter (max 240 chars with hook), LinkedIn (professional insight angle), Instagram (visual/aspirational angle).\nFormat with clear section headers.`,

    // ── Product Launch Pipeline ─────────────────────────────────────────────
    "product-value": `${base}Craft a razor-sharp value proposition for this product/service. Structure: [Who it's for] + [The core problem] + [Your unique solution] + [The transformation promised]. Then write it as one punchy paragraph under 120 words. Be bold and specific — no corporate filler.`,

    "product-features": `${base}${prev}Based on this positioning, create benefit-driven feature messaging. For 5 key features: feature name, one-sentence customer benefit in plain language, a concrete proof point or example. Format cleanly. Total max 300 words.`,

    "product-taglines": `${base}${prev}Based on the product positioning above, generate 10 tagline variants. Label each: [Aspirational], [Problem-focused], [Bold/Provocative], [Minimalist], [Social proof], [Question], [How-to], [Outcome], [Contrast], [Ultra-short — 3 words max]. Mark your top 3 with ★ and one sentence on why each wins.`,

    "product-email": `${base}${prev}Write a product launch announcement email. Include: subject line (with a backup option), opening that creates immediate desire, body covering what it is / why it matters / 3 key benefits as bullets / social proof placeholder / clear CTA. ~220 words. Write as if to a warm, engaged list.`,

    "product-social": `${base}${prev}Create a 5-post LinkedIn launch sequence for this product (Day 1–5). Each post: different angle, strong hook, genuine value, a question or CTA. Day 1: problem setup. Day 2: solution reveal. Day 3: use-case story. Day 4: behind-the-scenes. Day 5: limited offer/urgency. ~150 words each.`,

    // ── Technical Documentation Pipeline ────────────────────────────────────
    "tech-overview": `${base}Write a technical product overview. Cover: what it is in one sentence, the core problem it solves, primary technical capabilities (4-5 bullet points), supported use cases, and the ideal technical user persona. Use precise language without being condescending.`,

    "tech-arch": `${base}${prev}Based on the overview, write an architecture guide. Include: system design philosophy, key components and their responsibilities, data flow description, external integration points, and scalability considerations. Include a simple ASCII architecture diagram.`,

    "tech-quickstart": `${base}${prev}Create a developer quick start guide. Include: prerequisites list, installation steps with CLI commands in code blocks, environment setup, a working "Hello World" example with commented code, and 3 common gotchas with solutions. Make it copy-paste friendly.`,

    "tech-api": `${base}${prev}Generate an API reference section. Design 4 realistic endpoints for this system. For each: endpoint name, HTTP method + path, description, request parameters table, example request body (JSON), example success response (JSON). Add an authentication section and an error codes table.`,

    "tech-faq": `${base}${prev}Write a developer FAQ with 9 questions spanning: initial setup issues, configuration questions, common integration challenges, performance considerations, and advanced usage patterns. Each answer should be direct and technically accurate. Organize from basic to advanced.`,

    // ── Email Campaign Pipeline ─────────────────────────────────────────────
    "email-strategy": `${base}Create a full email campaign strategy. Define: campaign goal, target segment profile, core narrative arc (the emotional/logical journey), a 5-email sequence overview with subject line concepts for each, and 3 KPIs to measure success. Be strategic, not generic.`,

    "email-subjects": `${base}${prev}Generate 18 subject line variants for the campaign. Organize into groups: Curiosity (6), Direct Benefit (6), Urgency/Scarcity (3), Story/Intrigue (3). Include a 40-char preview text for each. Mark the top 5 with ★ and briefly explain why they'll win in a crowded inbox.`,

    "email-email1": `${base}${prev}Write Email 1 of the sequence (Welcome & Hook). Use one of the starred subject lines. Goal: establish the relationship, create intrigue, make the reader feel deeply understood. Open with a story or bold statement. Soft CTA at the end. ~200 words. No salesy language.`,

    "email-email2": `${base}${prev}Write Email 2 (Value Delivery). Deliver one genuinely useful insight, framework, or story related to the topic. Build trust and authority. Reference the previous email subtly. End with a soft bridge to what's coming next. ~250 words.`,

    "email-email3": `${base}${prev}Write Email 3 (Conversion). Make the offer. Handle the 3 biggest objections in the copy. Include a testimonial placeholder. Create urgency without being pushy. Clear named CTA (not generic "click here"). P.S. line that adds value or urgency. ~220 words.`,
  };

  return (
    prompts[stageId] ||
    `${base}${prev}Continue the content pipeline for this stage. Build meaningfully on the previous output and advance toward the final deliverable.`
  );
}

// ─── Helpers ───────────────────────────────────────────────────────────────

export function getTemplate(id: string): Template | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

export function getPersona(id: string): Persona | undefined {
  return PERSONAS.find((p) => p.id === id);
}
