const SAMPLE = [
  { label: "Hook", text: "If your videos get views but no sales, your opening is probably doing the wrong job." },
  { label: "Problem", text: "Most creators explain the product before giving the viewer a reason to care." },
  { label: "Solution", text: "Open with the costly mistake, then show the smallest useful fix." },
  { label: "Proof", text: "This keeps every structural note tied to a sentence in the transcript." },
  { label: "CTA", text: "Save the pattern, then test it in your own voice." },
];

export function SampleResult() {
  return (
    <section className="px-6 py-[72px]">
      <div className="mx-auto grid max-w-[1100px] gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-xl border border-line bg-surface p-6">
          <div className="text-xs font-bold uppercase tracking-[0.08em] text-irislight">Sample transcript</div>
          <h2 className="mt-3 text-2xl font-bold tracking-[-0.03em] text-ink">See the words before trusting the analysis</h2>
          <p className="mt-4 text-sm leading-7 text-body">
            If your videos get views but no sales, your opening is probably doing the wrong job.
            Most creators explain the product before giving the viewer a reason to care. Open with
            the costly mistake, then show the smallest useful fix. This keeps every structural note
            tied to a sentence in the transcript. Save the pattern, then test it in your own voice.
          </p>
          <p className="mt-4 text-xs leading-5 text-muted">
            This illustrative sample shows the result format. Real output depends on the source audio and must be reviewed.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {SAMPLE.map((item) => (
            <article key={item.label} className="rounded-xl border border-linesub bg-canvas p-4">
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-irislight">{item.label}</div>
              <p className="mt-2 text-sm leading-6 text-body">{item.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
