// app/(dashboard)/dashboard/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { TEMPLATES, PERSONAS, type Template, type Persona } from "@/lib/pipeline";
import { useToast } from "@/hooks/use-toast";

// ─── Dashboard Page ────────────────────────────────────────────────────────

export default function DashboardPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [template, setTemplate] = useState<Template | null>(null);
  const [persona, setPersona] = useState<Persona>(PERSONAS[0]);
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState("");
  const [credits, setCredits] = useState<number | null>(null);
  const [isPro, setIsPro] = useState(false);

  // Fetch user credits on mount
  useEffect(() => {
    fetch("/api/user")
      .then((r) => r.json())
      .then((d) => {
        setCredits(d.credits);
        setIsPro(d.isPro);
      })
      .catch(() => { });
  }, []);

  const handleLaunch = () => {
    const trimmed = input.trim();
    if (!template) return;
    if (!trimmed) { setInputError("Please describe your topic or brief."); return; }
    if (trimmed.length < 10) { setInputError("Give a bit more detail — at least 10 characters."); return; }
    if (!isPro && credits !== null && credits <= 0) {
      toast({
        title: "No credits remaining",
        description: "Upgrade to Pro for unlimited pipelines.",
        variant: "destructive",
      });
      return;
    }

    setInputError("");

    // Encode params and navigate to pipeline runner
    const params = new URLSearchParams({
      template: template.id,
      persona: persona.id,
      input: trimmed,
    });
    router.push(`/pipeline?${params.toString()}`);
  };

  const placeholders: Record<string, string> = {
    blog: "e.g. Why remote work is making junior employees fall behind — and what companies need to do about it",
    product: "e.g. An AI writing tool for solo founders who need landing pages, emails, and social posts without a copywriter",
    technical: "e.g. A REST API that converts natural language queries into SQL and executes them against any PostgreSQL database",
    email: "e.g. Re-engagement campaign for users who signed up but haven't logged a workout in 30 days",
  };

  return (
    <div className="min-h-screen bg-bg noise-bg pb-24">
      {/* Hero */}
      <div className="text-center px-6 pt-24 pb-16 fade-up">
        <div className="inline-flex items-center gap-2 bg-amber/10 border border-amber/25 rounded-full px-5 py-2 mb-8 shadow-[0_0_15px_rgba(245,166,35,0.15)]">
          <span className="text-amber font-mono text-[11px] uppercase tracking-[0.15em] font-semibold">Beta — AI Pipeline Platform</span>
        </div>
        <h1 className="font-display text-6xl md:text-8xl font-extrabold leading-tight tracking-tight mb-6">
          <span className="gradient-text">FlowCraft</span>
        </h1>
        <p className="text-text2 text-xl md:text-2xl max-w-2xl mx-auto leading-relaxed font-light mb-8">
          Chain AI stages into intelligent content pipelines.<br />
          Each step refines the last.
        </p>

        {/* User Profile */}
        <div className="absolute top-6 right-6">
          <UserButton afterSignOutUrl="/sign-in" />
        </div>

        {/* Credits Pill */}
        {credits !== null && (
          <div className="inline-flex items-center justify-center gap-2 px-5 py-2 bg-bg2/50 border border-border backdrop-blur-md rounded-full shadow-lg">
            <span className="relative flex h-2 w-2">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isPro ? 'bg-emerald-400' : credits > 0 ? 'bg-amber' : 'bg-rose-400'}`}></span>
              <span className={`relative inline-flex rounded-full h-2 w-2 ${isPro ? 'bg-emerald-500' : credits > 0 ? 'bg-amber' : 'bg-rose-500'}`}></span>
            </span>
            <span className={`text-[13px] font-medium tracking-wide ${isPro ? "text-emerald-400" : credits > 0 ? "text-amber" : "text-rose-400"}`}>
              {isPro ? "Pro Plan — Unlimited Access" : `${credits} pipeline credit${credits !== 1 ? "s" : ""} remaining`}
            </span>
          </div>
        )}
      </div>

      <div className="max-w-5xl mx-auto px-6 space-y-16">

        {/* Step 1: Template */}
        <section className="fade-up" style={{ animationDelay: "0.1s" }}>
          <SectionLabel number="01" label="Choose a pipeline template" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                onClick={() => setTemplate(t)}
                className={`card text-left rounded-2xl p-6 noise-bg transition-all flex flex-col h-full group ${template?.id === t.id ? "selected ring-2 ring-amber/50 bg-amber/[0.03]" : "hover:border-amber/30 hover:bg-bg2/80"
                  }`}
              >
                <div className="text-4xl mb-4 group-hover:scale-110 transition-transform origin-left">{t.emoji}</div>
                <div className="font-display font-bold text-xl mb-2 text-text">{t.name}</div>
                <div className="text-text2 text-sm leading-relaxed mb-6 flex-grow">{t.description}</div>

                {/* Pipeline Stages Preview */}
                <div className="flex flex-wrap gap-2 mt-auto pt-4 border-t border-border/50">
                  {t.stages.map((s, i) => (
                    <div key={s.id} className="flex items-center gap-2">
                      <span className={`font-mono text-[10px] px-2 py-1 rounded-md uppercase tracking-wider font-semibold transition-colors
                        ${template?.id === t.id ? 'bg-amber/15 text-amber' : 'bg-bg3 text-text3 group-hover:bg-amber/10 group-hover:text-amber/80'}`}>
                        {s.name}
                      </span>
                      {i < t.stages.length - 1 && <span className="text-border/80 text-[10px]">→</span>}
                    </div>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Step 2: Persona */}
        <section className="fade-up" style={{ animationDelay: "0.15s" }}>
          <SectionLabel number="02" label="Select a writing persona" />
          <div className="bg-bg2/40 border border-border rounded-2xl p-6">
            <div className="flex flex-wrap gap-4 mb-4">
              {PERSONAS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPersona(p)}
                  className={`persona-chip shadow-sm ${persona.id === p.id ? "selected" : "hover:bg-bg3"}`}
                  style={persona.id === p.id ? { color: p.color, borderColor: p.color, backgroundColor: `${p.color}15`, boxShadow: `0 0 0 1px ${p.color}` } : {}}
                >
                  <span className="text-xl drop-shadow-md">{p.emoji}</span>
                  <div className="text-left">
                    <div className="font-semibold text-[14px] leading-tight">{p.name}</div>
                    <div className="text-[12px] opacity-75 font-medium">{p.role}</div>
                  </div>
                </button>
              ))}
            </div>
            {persona && (
              <div className="flex items-start gap-3 mt-5 p-4 bg-bg3/50 rounded-xl border border-border/50">
                <span className="text-amber mt-0.5">✦</span>
                <p className="text-text2 text-sm font-medium leading-relaxed italic">{persona.hint}</p>
              </div>
            )}
          </div>
        </section>

        {/* Step 3: Input */}
        <section className="fade-up" style={{ animationDelay: "0.2s" }}>
          <SectionLabel number="03" label="Describe your topic or brief" />
          <div className="relative group">
            <textarea
              rows={4}
              placeholder={
                template
                  ? placeholders[template.id]
                  : "Select a pipeline template first to enter your brief…"
              }
              value={input}
              onChange={(e) => { setInput(e.target.value); setInputError(""); }}
              disabled={!template}
              className={`w-full rounded-2xl px-5 py-4 text-[16px] leading-relaxed resize-y min-h-[120px] shadow-inner
                bg-bg2/80 border border-border text-text outline-none
                focus:border-amber focus:ring-4 focus:ring-amber/10 focus:bg-bg2
                placeholder:text-text3/70 transition-all font-medium
                ${!template ? "opacity-50 cursor-not-allowed bg-bg3" : "hover:border-border/80"}
              `}
            />
            {template && !input && (
              <div className="absolute right-4 bottom-4 pointer-events-none text-[11px] font-mono text-text3 uppercase tracking-wider">
                Markdown Supported
              </div>
            )}
          </div>
          {inputError && (
            <div className="flex items-center gap-2 mt-3 text-rose-400 bg-rose-400/10 px-4 py-2 rounded-lg text-[13px] font-medium border border-rose-400/20">
              <span>⚠</span> {inputError}
            </div>
          )}
        </section>

        {/* Launch */}
        <div className="text-center fade-up pt-8 pb-12" style={{ animationDelay: "0.25s" }}>
          <button
            onClick={handleLaunch}
            disabled={!template || !input.trim() || (!isPro && credits !== null && credits <= 0)}
            className={`btn-primary rounded-2xl px-12 py-4 text-[17px] tracking-wide shadow-xl overflow-hidden relative group
              ${(!template || !input.trim() || (!isPro && credits !== null && credits <= 0)) ? 'opacity-50 saturate-50' : ''}`}
          >
            {/* Shimmer effect inside button */}
            <div className="absolute inset-0 -translate-x-full group-hover:animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>

            <span className="text-[20px] relative z-10 drop-shadow-sm">⚡</span>
            <span className="relative z-10 font-bold">Launch AI Pipeline</span>
          </button>

          <div className="mt-4 min-h-[24px]">
            {!template ? (
              <p className="text-text3 text-[13px] font-medium">Select a template above to get started</p>
            ) : (!isPro && credits !== null && credits <= 0) ? (
              <p className="text-rose-400 text-[13px] font-medium font-mono">Out of credits. Upgrade to run pipeline.</p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionLabel({ number, label }: { number: string; label: string }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className="font-mono text-[11px] font-medium text-amber bg-amber/10 border border-amber/25 rounded px-2 py-0.5 tracking-[0.05em]">
        {number}
      </span>
      <span className="font-semibold text-[12px] text-text2 uppercase tracking-[0.08em]">
        {label}
      </span>
    </div>
  );
}
