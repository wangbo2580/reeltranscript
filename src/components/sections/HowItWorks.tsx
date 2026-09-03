import { SectionLabel } from "@/components/ui/SectionLabel";

const STEPS = [
  {
    n: "1",
    title: "Bring the Shortlist",
    body: "Start with one to three public TikTok links for free. ReelTranscript does not pretend to discover winning ads or verify their performance.",
  },
  {
    n: "2",
    title: "Review Every Claim",
    body: "Check Hook, audience pain, offer or solution, proof, and CTA against the transcript. Edit the draft where context says it is wrong.",
  },
  {
    n: "3",
    title: "Export the Handoff",
    body: "Download a report that keeps evidence timestamps, manual review states, coverage gaps, and failed links visible for the next brief.",
  },
];

export function HowItWorks() {
  return (
    <section className="px-6 py-[88px]">
      <div className="mx-auto max-w-[1100px]">
        <div className="mb-12">
          <SectionLabel>How It Works</SectionLabel>
          <h2 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-ink">
            From selected links to an auditable message brief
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
