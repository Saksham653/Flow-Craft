// app/(dashboard)/pipeline/page.tsx
"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { getTemplate, getPersona } from "@/lib/pipeline";
import type { Template, Persona } from "@/lib/pipeline";

// ─── Stage Status ──────────────────────────────────────────────────────────

type StageStatus = "idle" | "running" | "done" | "error";

interface StageState {
  status: StageStatus;
  output: string;
  tokens: number;
  durationMs: number;
  error?: string;
}

// ─── Pipeline Page ─────────────────────────────────────────────────────────

function PipelineContent() {
  const searchParams = useSearchParams();
  const router       = useRouter();

  const templateId = searchParams.get("template") ?? "";
  const personaId  = searchParams.get("persona")  ?? "";
  const input      = searchParams.get("input")    ?? "";

  const template = getTemplate(templateId);
  const persona  = getPersona(personaId);

  // Redirect back if params are invalid
  useEffect(() => {
    if (!template || !persona || !input) {
      router.replace("/dashboard");
    }
  }, [template, persona, input, router]);

  if (!template || !persona || !input) return null;

  return <PipelineRunner template={template} persona={persona} input={input} />;
}

// ─── Main Runner ───────────────────────────────────────────────────────────

function PipelineRunner({
  template,
  persona,
  input,
}: {
  template: Template;
  persona: Persona;
  input: string;
}) {
  const router = useRouter();

  // Pipeline session ID returned by API after first stage
  const [pipelineId, setPipelineId] = useState<string | null>(null);

  // Stage states
  const [stages, setStages] = useState<Record<string, StageState>>(() =>
    Object.fromEntries(
      template.stages.map((s) => [
        s.id,
        { status: "idle", output: "", tokens: 0, durationMs: 0 },
      ])
    )
  );

  const [activeStageId, setActiveStageId] = useState(template.stages[0].id);
  const [isRunning, setIsRunning]         = useState(false);
  const [view, setView]                   = useState<"pipeline" | "export">("pipeline");
  const outputEndRef = useRef<HTMLDivElement>(null);

  const allDone = template.stages.every((s) => stages[s.id]?.status === "done");

  // Auto-scroll
  useEffect(() => {
    outputEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [stages[activeStageId]?.output]);

  // ── Run a single stage ─────────────────────────────────────────────────

  const runStage = useCallback(
    async (stageIndex: number, currentPipelineId?: string) => {
      const stage    = template.stages[stageIndex];
      const prevStage = stageIndex > 0 ? template.stages[stageIndex - 1] : null;
      const prevOutput = prevStage ? stages[prevStage.id]?.output ?? null : null;

      setActiveStageId(stage.id);
      setStages((s) => ({
        ...s,
        [stage.id]: { ...s[stage.id], status: "running", error: undefined },
      }));

      try {
        const res = await fetch("/api/pipeline/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pipelineId:     currentPipelineId ?? pipelineId,
            templateId:     template.id,
            personaId:      persona.id,
            input,
            stageIndex,
            previousOutput: prevOutput,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error ?? `HTTP ${res.status}`);
        }

        // Save pipeline ID from first stage
        if (!pipelineId && data.pipelineId) {
          setPipelineId(data.pipelineId);
        }

        setStages((s) => ({
          ...s,
          [stage.id]: {
            status: "done",
            output: data.output,
            tokens: data.usage?.totalTokens ?? 0,
            durationMs: data.usage?.durationMs ?? 0,
          },
        }));

        return { output: data.output, pipelineId: data.pipelineId };
      } catch (error: any) {
        setStages((s) => ({
          ...s,
          [stage.id]: { ...s[stage.id], status: "error", error: error.message },
        }));
        throw error;
      }
    },
    [template, persona, input, pipelineId, stages]
  );

  // ── Run all stages sequentially ────────────────────────────────────────

  const runAll = useCallback(async () => {
    if (isRunning) return;
    setIsRunning(true);

    let currentPipelineId = pipelineId;
    // Keep local copy of outputs for chaining without stale closure
    const localOutputs: Record<string, string> = {};

    for (let i = 0; i < template.stages.length; i++) {
      const stage = template.stages[i];
      if (stages[stage.id]?.status === "done") {
        localOutputs[stage.id] = stages[stage.id].output;
        continue;
      }

      const prevStage   = i > 0 ? template.stages[i - 1] : null;
      const prevOutput  = prevStage ? localOutputs[prevStage.id] ?? null : null;

      setActiveStageId(stage.id);
      setStages((s) => ({
        ...s,
        [stage.id]: { ...s[stage.id], status: "running", error: undefined },
      }));

      try {
        const res = await fetch("/api/pipeline/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pipelineId:     currentPipelineId,
            templateId:     template.id,
            personaId:      persona.id,
            input,
            stageIndex:     i,
            previousOutput: prevOutput,
          }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);

        if (!currentPipelineId && data.pipelineId) {
          currentPipelineId = data.pipelineId;
          setPipelineId(data.pipelineId);
        }

        localOutputs[stage.id] = data.output;

        setStages((s) => ({
          ...s,
          [stage.id]: {
            status: "done",
            output: data.output,
            tokens: data.usage?.totalTokens ?? 0,
            durationMs: data.usage?.durationMs ?? 0,
          },
        }));
      } catch (error: any) {
        setStages((s) => ({
          ...s,
          [stage.id]: { ...s[stage.id], status: "error", error: error.message },
        }));
        setIsRunning(false);
        return; // Stop on first error
      }
    }

    setIsRunning(false);
  }, [isRunning, pipelineId, template, persona, input, stages]);

  const doneCount    = template.stages.filter((s) => stages[s.id]?.status === "done").length;
  const nextStageIdx = template.stages.findIndex((s) => stages[s.id]?.status === "idle" || stages[s.id]?.status === "error");

  return (
    <div className="min-h-screen flex flex-col bg-bg">
      {/* Top Bar */}
      <header className="flex items-center justify-between px-7 py-4 border-b border-border bg-bg2 sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <button onClick={() => router.push("/dashboard")}
            className="btn-ghost rounded-lg px-4 py-1.5 text-[13px]">
            ← Back
          </button>
          <div className="h-5 w-px bg-border" />
          <span className="font-display font-bold text-[17px]">
            {template.emoji} {template.name}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="persona-chip text-[12px] py-1.5 px-3"
            style={{ borderColor: persona.color, color: persona.color }}>
            {persona.emoji} {persona.name}
          </div>
          {allDone && (
            <button onClick={() => setView("export")}
              className="btn-primary rounded-lg px-4 py-2 text-[13px]">
              Export Doc →
            </button>
          )}
        </div>
      </header>

      {view === "export" ? (
        <ExportView
          template={template}
          stages={stages}
          input={input}
          onBack={() => setView("pipeline")}
        />
      ) : (
        <>
          {/* Progress Rail */}
          <div className="px-7 pt-6 pb-0 bg-bg2 border-b border-border">
            <div className="flex items-center mb-5">
              {template.stages.map((stage, idx) => {
                const st = stages[stage.id]?.status ?? "idle";
                const isActive = activeStageId === stage.id;
                return (
                  <div key={stage.id}
                    className="flex items-center"
                    style={{ flex: idx < template.stages.length - 1 ? 1 : "none" }}>
                    <div
                      className="flex flex-col items-center gap-1.5 cursor-pointer"
                      onClick={() => st === "done" && setActiveStageId(stage.id)}>
                      <div className={`stage-node ${st === "running" ? "active" : st === "done" ? "done" : ""}`}>
                        {st === "running" ? <Spinner size={14} /> : st === "done" ? "✓" : stage.icon}
                      </div>
                      <span className={`text-[10.5px] font-medium text-center max-w-[70px] leading-tight
                        ${isActive ? "text-amber" : st === "done" ? "text-emerald-400" : "text-text3"}`}>
                        {stage.name}
                      </span>
                    </div>
                    {idx < template.stages.length - 1 && (
                      <div className={`connector mx-1.5 mb-5 ${st === "done" ? "done" : st === "running" ? "active" : ""}`} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Main Panel */}
          <div className="flex flex-1 overflow-hidden">
            {/* Sidebar */}
            <aside className="w-56 border-r border-border py-5 flex-shrink-0 overflow-y-auto">
              {template.stages.map((stage, idx) => {
                const st = stages[stage.id]?.status ?? "idle";
                const isActive = activeStageId === stage.id;
                return (
                  <div key={stage.id}
                    onClick={() => setActiveStageId(stage.id)}
                    className={`px-5 py-3 cursor-pointer transition-all
                      ${isActive ? "bg-amber/7 border-l-[3px] border-amber" : "border-l-[3px] border-transparent hover:bg-white/3"}`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-[13px] font-semibold
                        ${isActive ? "text-amber" : st === "done" ? "text-text" : "text-text2"}`}>
                        {stage.name}
                      </span>
                      <span className={`text-[10px]
                        ${st === "done" ? "text-emerald-400" : st === "running" ? "text-amber" : st === "error" ? "text-rose-400" : "text-text3"}`}>
                        {st === "done" ? "✓ done" : st === "running" ? "•••" : st === "error" ? "✗ err" : "idle"}
                      </span>
                    </div>
                    <div className="text-[11.5px] text-text3 leading-tight">{stage.desc}</div>
                    {st === "done" && stages[stage.id]?.durationMs > 0 && (
                      <div className="text-[10px] text-text3 mt-1 font-mono">
                        {(stages[stage.id].durationMs / 1000).toFixed(1)}s · {stages[stage.id].tokens} tok
                      </div>
                    )}
                  </div>
                );
              })}
            </aside>

            {/* Output Panel */}
            <main className="flex-1 flex flex-col overflow-hidden">
              {(() => {
                const stage  = template.stages.find((s) => s.id === activeStageId)!;
                const st     = stages[activeStageId];
                const stageIdx = template.stages.indexOf(stage);
                return (
                  <>
                    <div className="px-7 py-4 border-b border-border bg-amber/3 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-[16px] mb-0.5">{stage.name}</div>
                        <div className="text-text2 text-[12.5px]">{stage.desc}</div>
                      </div>
                      <div className="flex gap-2.5">
                        {st?.output && <CopyBtn text={st.output} />}
                        {st?.status !== "running" && (
                          <button
                            className="btn-ghost rounded-lg px-4 py-1.5 text-[13px]"
                            disabled={isRunning}
                            onClick={async () => {
                              setIsRunning(true);
                              try { await runStage(stageIdx); }
                              finally { setIsRunning(false); }
                            }}>
                            {st?.status === "done" ? "↺ Regen" : "▶ Run"}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-7">
                      {st?.status === "idle" && !st.output && (
                        <EmptyState stageIndex={stageIdx} />
                      )}
                      {st?.status === "running" && (
                        <div className="flex items-center gap-3 text-amber py-3">
                          <Spinner size={18} />
                          <span className="font-mono text-[13px]">
                            Generating {stage.name} via Groq…
                          </span>
                        </div>
                      )}
                      {st?.status === "error" && (
                        <div className="text-rose-400 font-mono text-[13px] bg-rose-400/8 border border-rose-400/20 rounded-xl p-4">
                          ✗ {st.error}
                        </div>
                      )}
                      {st?.output && (
                        <div className="prose prose-invert prose-sm max-w-none output-box">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {st.output}
                          </ReactMarkdown>
                        </div>
                      )}
                      <div ref={outputEndRef} />
                    </div>
                  </>
                );
              })()}
            </main>
          </div>

          {/* Bottom Bar */}
          <footer className="px-7 py-4 border-t border-border bg-bg2 flex items-center justify-between">
            <span className="text-text2 text-[13px]">
              {doneCount} / {template.stages.length} stages complete
              {pipelineId && (
                <span className="text-text3 font-mono ml-3 text-[11px]">
                  #{pipelineId.slice(-8)}
                </span>
              )}
            </span>
            <div className="flex gap-3">
              {!allDone && nextStageIdx >= 0 && (
                <button
                  className="btn-ghost rounded-lg px-5 py-2.5 text-[14px]"
                  disabled={isRunning}
                  onClick={async () => {
                    setIsRunning(true);
                    try { await runStage(nextStageIdx); }
                    finally { setIsRunning(false); }
                  }}>
                  {isRunning ? <><Spinner size={13} /> Running…</> : `▶ ${template.stages[nextStageIdx]?.name}`}
                </button>
              )}
              <button
                className="btn-primary rounded-lg px-6 py-2.5 text-[14px]"
                disabled={isRunning || allDone}
                onClick={runAll}>
                {isRunning ? <><Spinner size={13} /> Processing…</> : allDone ? "✓ All Complete" : "⚡ Run All"}
              </button>
            </div>
          </footer>
        </>
      )}
    </div>
  );
}

// ─── Export View ───────────────────────────────────────────────────────────

function ExportView({
  template,
  stages,
  input,
  onBack,
}: {
  template: Template;
  stages: Record<string, StageState>;
  input: string;
  onBack: () => void;
}) {
  const fullDoc = template.stages
    .map((s) => `# ${s.name}\n\n${stages[s.id]?.output ?? "(not generated)"}`)
    .join("\n\n---\n\n");

  return (
    <div className="flex-1 overflow-y-auto p-10">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-start justify-between mb-8">
          <div>
            <button onClick={onBack}
              className="btn-ghost rounded-lg px-4 py-1.5 text-[13px] mb-4">
              ← Back to Pipeline
            </button>
            <h2 className="font-display text-3xl font-bold mb-2">Assembled Document</h2>
            <p className="text-text2 text-[13.5px]">
              Topic: <em>{input.slice(0, 80)}{input.length > 80 ? "…" : ""}</em>
              {" "}· {template.stages.length} stages · {template.name}
            </p>
          </div>
          <CopyBtn text={fullDoc} label="Copy All" />
        </div>

        <div className="space-y-8">
          {template.stages.map((stage) => {
            const output = stages[stage.id]?.output;
            return (
              <div key={stage.id} className="rounded-xl border border-border overflow-hidden">
                <div className="px-5 py-3.5 bg-bg3 border-b border-border flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[10.5px] text-amber bg-amber/10 px-2 py-0.5 rounded">
                      {stage.icon}
                    </span>
                    <span className="font-semibold text-[14px]">{stage.name}</span>
                  </div>
                  {output && <CopyBtn text={output} />}
                </div>
                <div className="p-6">
                  {output ? (
                    <div className="prose prose-invert prose-sm max-w-none output-box text-[13px]">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{output}</ReactMarkdown>
                    </div>
                  ) : (
                    <div className="text-text3 font-mono text-[12px]">Not generated</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Small components ──────────────────────────────────────────────────────

function EmptyState({ stageIndex }: { stageIndex: number }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[280px] gap-4 opacity-50">
      <div className="w-16 h-16 rounded-full border border-dashed border-border flex items-center justify-center text-2xl">
        {stageIndex === 0 ? "⬡" : "↓"}
      </div>
      <div className="text-center">
        <div className="font-semibold mb-1">
          {stageIndex === 0 ? "Ready to begin" : "Waiting for previous stages"}
        </div>
        <div className="text-text2 text-[13px]">
          {stageIndex === 0 ? "Click ▶ Run or use ⚡ Run All" : "Complete prior stages or click ▶ Run"}
        </div>
      </div>
    </div>
  );
}

function Spinner({ size = 16 }: { size?: number }) {
  return (
    <span
      style={{
        display: "inline-block",
        width: size, height: size,
        border: `2px solid rgba(245,166,35,0.2)`,
        borderTopColor: "var(--amber)",
        borderRadius: "50%",
        animation: "spin 0.7s linear infinite",
        flexShrink: 0,
      }}
    />
  );
}

function CopyBtn({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={copy}
      className="btn-ghost rounded-lg px-3.5 py-1.5 text-[12px]">
      {copied ? "✓ Copied" : label}
    </button>
  );
}

// ─── Page export ───────────────────────────────────────────────────────────

export default function PipelinePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <Spinner size={32} />
      </div>
    }>
      <PipelineContent />
    </Suspense>
  );
}
