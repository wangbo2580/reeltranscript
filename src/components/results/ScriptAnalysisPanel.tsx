import type { ScriptAnalysis, ScriptSectionKey } from "@/lib/script-analysis";
import { formatTimestamp } from "@/lib/time";

const SECTIONS: Array<{ key: ScriptSectionKey; label: string; hint: string }> = [
  { key: "hook", label: "Hook", hint: "The opening line that earns attention" },
  { key: "problem", label: "Audience pain", hint: "The tension or pain being named" },
  { key: "solution", label: "Offer / solution", hint: "The method, offer, or next step" },
  { key: "proof", label: "Proof", hint: "Evidence, result, or reason to believe" },
  { key: "cta", label: "CTA", hint: "The action the viewer is asked to take" },
];

type Props = {
  analysis: ScriptAnalysis;
  /** When provided, timestamp badges become buttons that jump to the segment. */
  onSeek?: (segmentIndex: number) => void;
};

export function ScriptAnalysisPanel({ analysis, onSeek }: Props) {
  return (
    <section className="mt-5 border-t border-linesub pt-5" aria-labelledby="script-structure">
      <div className="mb-3">
        <h3 id="script-structure" className="text-sm font-bold text-ink">
          Message evidence draft
        </h3>
        <p className="mt-1 text-xs leading-5 text-muted">
          Each field maps back to source text — click a timestamp to inspect it. Missing evidence
          stays unresolved, and the draft should be reviewed before it becomes a brief.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {SECTIONS.map((section) => {
          const evidence = analysis[section.key];
          const hasTime = typeof evidence.start === "number";
          const canSeek = !!onSeek && typeof evidence.segmentIndex === "number";
          return (
            <article key={section.key} className="rounded-lg border border-linesub bg-canvas/60 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-irislight">
                  {section.label}
                </div>
                {hasTime ? (
                  canSeek ? (
                    <button
                      type="button"
                      onClick={() => onSeek!(evidence.segmentIndex!)}
                      className="rounded font-mono text-[10px] tabular-nums text-irislight underline decoration-dotted underline-offset-2 hover:text-body"
                    >
                      {formatTimestamp(evidence.start!)}
                    </button>
                  ) : (
                    <span className="font-mono text-[10px] tabular-nums text-faint">
                      {formatTimestamp(evidence.start!)}
                    </span>
                  )
                ) : null}
              </div>
              <p className="mt-1 text-[11px] text-faint">{section.hint}</p>
              <p className="mt-2 text-sm leading-6 text-body">{evidence.text}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
