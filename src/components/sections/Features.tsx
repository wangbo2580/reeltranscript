import { SectionLabel } from "@/components/ui/SectionLabel";
import { Button } from "@/components/ui/Button";
import { TrackedLink } from "@/components/TrackedLink";

const FEATURES = [
  {
    title: "Clean Transcript Text",
    pro: false,
    body: "Turn the speech in a public TikTok into editable text, with timestamps when the transcription provider returns reliable timing data.",
  },
  {
    title: "Useful Export Formats",
    pro: false,
    body: "Copy the transcript or download TXT for free. A minute pack or Pro unlocks SRT and VTT exports for captioning and editing workflows.",
  },
  {
    title: "Client-ready Audit Export",
    pro: false,
    body: "Free and Pro both export a source-linked message brief with transcript evidence and review states. The optional audit maps Hook, pain, offer, proof, and CTA back to their supporting lines.",
  },
  {
    title: "Batch Comparison and Library",
    pro: false,
    body: "Compare up to three selected videos on Free or 10 on Pro. Signed-in users can save reviewed transcripts to a searchable Library.",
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
              Get the words first.
              <br />
              Keep the evidence attached.
            </h2>
            <p className="mb-4 text-[15px] leading-[1.7] text-muted">
              This TikTok transcript generator turns the spoken audio of a public video into text
              you can correct and export first. Everything beside it builds on that transcript:
              subtitle files, translation, saved research, or a source-backed message brief.
            </p>
            <p className="mb-7 text-[15px] leading-[1.7] text-muted">
              Start with one video or a small batch, then review, export, save, or turn the
              selected videos into evidence you can hand off.
            </p>
            <Button href="#top">Generate a TikTok transcript — Free</Button>
            <nav
              aria-label="Explore tools, workflows, and guides"
              className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm"
            >
              <TrackedLink
                href="/tools"
                eventName="workflow_path_click"
                eventProps={{
                  source_page: "/",
                  destination: "/tools",
                  intent: "subtitle_and_audio_tools",
                  placement: "homepage_features",
                }}
                className="text-irislight underline decoration-iris/35 underline-offset-4 transition-colors hover:text-body"
              >
                Free subtitle &amp; audio tools
              </TrackedLink>
              <TrackedLink
                href="/use-cases"
                eventName="workflow_path_click"
                eventProps={{
                  source_page: "/",
                  destination: "/use-cases",
                  intent: "workflow_guides",
                  placement: "homepage_features",
                }}
                className="text-irislight underline decoration-iris/35 underline-offset-4 transition-colors hover:text-body"
              >
                Research &amp; review workflows
              </TrackedLink>
              <TrackedLink
                href="/blog"
                eventName="workflow_path_click"
                eventProps={{
                  source_page: "/",
                  destination: "/blog",
                  intent: "transcription_guides",
                  placement: "homepage_features",
                }}
                className="text-irislight underline decoration-iris/35 underline-offset-4 transition-colors hover:text-body"
              >
                Transcription guides
              </TrackedLink>
            </nav>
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
