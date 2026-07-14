import { SectionLabel } from "@/components/ui/SectionLabel";
import { Button } from "@/components/ui/Button";

const FEATURES = [
  {
    title: "TikTok First, Instagram Beta",
    pro: false,
    body: "TikTok is the stable launch focus. Public Instagram Reels stay in beta until provider reliability clears the launch gate.",
  },
  {
    title: ".SRT Export with Timestamps",
    pro: true,
    body: "Import into Premiere, CapCut, or DaVinci Resolve. Each line, precisely timed. Skip the manual work.",
  },
  {
    title: "30+ Languages, Auto-Detected",
    pro: false,
    body: "No dropdowns to configure. English, Spanish, Korean, Japanese, Chinese — detected from the audio.",
  },
  {
    title: "Save Only When You Choose",
    pro: false,
    body: "Source media is processed temporarily and discarded. Transcript text is stored only after you explicitly choose Save to Library.",
  },
  {
    title: "No Account Required",
    pro: false,
    body: "Try the core tool without signing in. An account is required only for Library storage, batch research, and Pro access.",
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
              The exact tool you need.
              <br />
              Nothing more.
            </h2>
            <p className="mb-7 text-[15px] leading-[1.7] text-muted">
              No 50-page feature list. No enterprise pricing. No onboarding. Paste a link,
              get the transcript.
            </p>
            <Button href="/#pricing">Start Transcribing — Free</Button>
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
