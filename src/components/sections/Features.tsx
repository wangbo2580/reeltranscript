import { SectionLabel } from "@/components/ui/SectionLabel";
import { Button } from "@/components/ui/Button";

const FEATURES = [
  {
    title: "Source-linked Message Fields",
    pro: false,
    body: "Hook, audience pain, offer or solution, proof, and CTA stay tied to the transcript line and timestamp that supports them.",
  },
  {
    title: "Three-video Evidence Preview",
    pro: false,
    body: "Use the daily free allowance to compare up to three selected public videos before deciding whether the workflow fits.",
  },
  {
    title: "Client-ready Audit Export",
    pro: false,
    body: "Free and Pro both export a Markdown brief or detailed CSV with evidence timestamps and review states. Compare up to 3 videos on Free or 10 on Pro; coverage and unavailable sources stay visible.",
  },
  {
    title: "Correct Before You Share",
    pro: false,
    body: "Edit every draft field in the batch matrix. Manual corrections are marked so generated and reviewed evidence do not get mixed together.",
  },
  {
    title: "TikTok First, Instagram Beta",
    pro: false,
    body: "TikTok is the stable focus. Public Instagram Reels remain beta, and failed, private, or unsupported sources stay explicit in the report.",
  },
];

export function Features() {
  return (
    <section className="px-6 py-[88px]">
      <div className="mx-auto max-w-[1100px]">
        <div className="grid grid-cols-1 items-start gap-9 md:grid-cols-2 md:gap-16">
          <div>
            <SectionLabel>What You Get</SectionLabel>
            <h2 className="mb-4 mt-3 text-3xl font-bold leading-[1.2] tracking-[-0.03em] text-ink">
              Audit the message.
              <br />
              Keep the evidence.
            </h2>
            <p className="mb-7 text-[15px] leading-[1.7] text-muted">
              This is the review layer after discovery: bring the videos you selected, verify
              what each one says, and hand off a source-backed brief.
            </p>
            <Button href="/batch">Build a 3-video audit — Free</Button>
          </div>

          <div className="flex flex-col gap-[22px]">
            {FEATURES.map((f) => (
              <div key={f.title} className="flex gap-3.5">
                <div className="feature-dot" />
                <div>
                  <div className="mb-[5px] text-[15px] font-semibold text-ink">
                    {f.title}
                    {f.pro && (
                      <span className="ml-1.5 rounded-[3px] bg-iris px-1.5 py-0.5 align-middle text-[9px] font-bold uppercase tracking-[0.06em] text-white">
                        Pro
                      </span>
                    )}
                  </div>
                  <div className="text-sm leading-[1.65] text-muted">{f.body}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
