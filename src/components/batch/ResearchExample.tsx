import { RESEARCH_DEMO } from "@/lib/research-demo";
import { ResearchPack } from "@/components/results/ResearchPack";

export function ResearchExample() {
  return (
    <details id="research-example" className="mb-6 rounded-xl border border-line bg-surface p-5">
      <summary className="cursor-pointer text-sm font-semibold text-irislight">See a three-script research example — no credits needed</summary>
      <p className="mt-3 text-sm leading-6 text-muted">Original fictional demonstration, not customer work or real video transcripts. Timestamps are illustrative. Nothing here proves views, conversions, or performance. The example does not replace your current batch or save to your Library.</p>
      <h2 className="mt-5 text-lg font-bold text-ink">Task: compare three desk-organization openings</h2>
      <p className="mt-2 text-sm leading-6 text-muted">A social-media editor wants a source-backed brief, not a prediction of which script will go viral.</p>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {RESEARCH_DEMO.map((source, index) => <article key={source.label} className="min-w-0 rounded-lg border border-linesub bg-canvas/50 p-4">
          <h3 className="text-sm font-bold text-ink">S{index + 1}: Demo {String.fromCharCode(65 + index)}</h3>
          {source.timestamps?.map(segment => <p key={segment.start} className="mt-2 text-xs leading-5 text-muted"><span className="font-mono text-faint">00:{String(segment.start).padStart(2, "0")} </span>{segment.text}</p>)}
          <p className="mt-3 text-xs leading-5 text-muted">Review: opening marked manually reviewed; proof remains unresolved.</p>
        </article>)}
      </div>
      <h3 className="mt-5 text-sm font-bold text-ink">Human-authored example brief</h3>
      <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-6 text-muted">
        <li><strong>Evidence:</strong> S1 at 00:00 opens with a problem; S2 at 00:00 offers a routine; S3 at 00:00 asks the viewer to diagnose a need before buying.</li>
        <li><strong>Interpretation:</strong> these are three different ways to introduce the same broad topic. The scripts do not establish which approach performs better.</li>
        <li><strong>Review correction:</strong> a description of a desk setup is not measured proof. Keep the proof field unresolved instead of turning the example into a productivity claim.</li>
        <li><strong>Next step:</strong> choose an opening that fits your audience, write your own example, and decide what evidence you need before publishing.</li>
      </ul>
      <ResearchPack sources={RESEARCH_DEMO} surface="demo" demo />
      <p className="mt-3 text-xs text-muted">To use your own material, enter supported public video links below. Normal transcription limits apply only when you submit those links.</p>
    </details>
  );
}
