import Link from "next/link";
import { SectionLabel } from "@/components/ui/SectionLabel";

const CASES = [
  {
    role: "Performance Marketer",
    href: "/use-cases/tiktok-competitor-analysis",
    before:
      "A shortlist of competitor videos, but no consistent view of their pains, offers, proof, and calls to action.",
    after:
      "Audit the same fields across every source, correct the draft, and keep the timestamp evidence attached.",
    bridge: "Shortlist → Evidence matrix → Test brief",
    cta: "Review the competitor-analysis workflow",
  },
  {
    role: "UGC Agency",
    href: "/use-cases/tiktok-transcript-for-ugc-agencies",
    before:
      "Sending clients or creators a folder of reference links and explaining the patterns again in every meeting.",
    after:
      "Export one reviewable brief with sources, evidence states, repeated hook terms, and failed links preserved.",
    bridge: "References → Reviewed audit → Client handoff",
    cta: "Build a UGC agency handoff",
  },
  {
    role: "Ad Review Team",
    href: "/use-cases/tiktok-ad-transcript",
    before:
      "Reviewing a public TikTok ad from memory and missing the exact wording of its offer or claim.",
    after:
      "Correct the transcript against the video, then mark the spoken hook, offer, proof, and CTA with timestamps when available.",
    bridge: "Public ad → Checked transcript → Claims brief",
    cta: "Inspect a TikTok ad transcript",
  },
  {
    role: "Creator Strategist",
    href: "/use-cases/batch-tiktok-transcription",
    before:
      "Copying a transcript into a general AI tool and losing the connection between its advice and the actual video.",
    after:
      "Keep the transcript beside every structure note and mark unsupported sections as unresolved instead of invented.",
    bridge: "Transcript → Traceable insight → Original direction",
    cta: "Compare a focused batch",
  },
];

export function UseCases() {
  return (
    <section className="px-6 py-[88px]">
      <div className="mx-auto max-w-[1100px]">
        <SectionLabel>Built for the handoff</SectionLabel>
        <h2 className="mb-10 mt-3 text-3xl font-bold tracking-[-0.03em] text-ink">
          After you find the references, make them usable
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {CASES.map((c) => (
            <article key={c.role} className="rounded-xl border border-line bg-surface p-6">
              <div className="mb-4 text-xs font-bold uppercase tracking-[0.07em] text-iris">
                {c.role}
              </div>
              <p className="mb-3 text-sm leading-[1.65] text-muted">
                <strong className="text-body">Before:</strong> {c.before}
              </p>
              <p className="mb-3 text-sm leading-[1.65] text-muted">
                <strong className="text-body">After:</strong> {c.after}
              </p>
              <p className="text-[13px] font-semibold text-irislight">{c.bridge}</p>
              <Link href={c.href} className="mt-4 inline-flex text-sm font-semibold text-irislight underline decoration-iris/35 underline-offset-4">
                {c.cta}
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
