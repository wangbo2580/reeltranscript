import type { ScriptAnalysis, ScriptSectionKey } from "@/lib/script-analysis";

const SECTIONS: Array<{ key: ScriptSectionKey; label: string; hint: string }> = [
  { key: "hook", label: "Hook", hint: "The opening line that earns attention" },
  { key: "problem", label: "Problem", hint: "The tension or pain being named" },
  { key: "solution", label: "Solution", hint: "The method, idea, or next step" },
  { key: "proof", label: "Proof", hint: "Evidence, result, or reason to believe" },
  { key: "cta", label: "CTA", hint: "The action the viewer is asked to take" },
];

export function ScriptAnalysisPanel({ analysis }: { analysis: ScriptAnalysis }) {
  return (
    <section className="mt-5 border-t border-linesub pt-5" aria-labelledby="script-structure">
      <div className="mb-3">
        <h3 id="script-structure" className="text-sm font-bold text-ink">
          Script structure draft
        </h3>
        <p className="mt-1 text-xs leading-5 text-muted">
          Evidence-first extraction from the transcript. Review each line against the source
          video before reusing it.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {SECTIONS.map((section) => (
          <article key={section.key} className="rounded-lg border border-linesub bg-canvas/60 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-irislight">
              {section.label}
            </div>
            <p className="mt-1 text-[11px] text-faint">{section.hint}</p>
            <p className="mt-2 text-sm leading-6 text-body">{analysis[section.key]}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
