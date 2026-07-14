import { SectionLabel } from "@/components/ui/SectionLabel";

const STEPS = [
  {
    n: "1",
    title: "Paste the Link",
    body: "Start with a public TikTok URL. Instagram Reels are available in beta. No extension or account is required for the first result.",
  },
  {
    n: "2",
    title: "Review the Transcript",
    body: "Speech recognition returns readable text and available timestamps. The result stays unsaved unless you explicitly choose otherwise.",
  },
  {
    n: "3",
    title: "Map and Reuse the Structure",
    body: "Review the Hook, Problem, Solution, Proof, and CTA draft. Save selected research or compare up to 10 videos with Pro.",
  },
];

export function HowItWorks() {
  return (
    <section className="px-6 py-[88px]">
      <div className="mx-auto max-w-[1100px]">
        <div className="mb-12">
          <SectionLabel>How It Works</SectionLabel>
          <h2 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-ink">
            From URL to reviewable script research
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="rounded-xl border border-line bg-surface p-6">
              <div className="mb-5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-iris/25 bg-iris/[0.12] text-[13px] font-bold text-irislight">
                {s.n}
              </div>
              <h3 className="mb-2 text-base font-bold text-ink">{s.title}</h3>
              <p className="text-sm leading-[1.65] text-muted">{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
