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
    title: "TikTok and Instagram Reels",
    pro: false,
    body: "TikTok is the stable focus. Public Instagram Reels are supported too, and failed, private, or unsupported sources stay explicit in the report.",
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
              Start with the transcript users are searching for. Then review, export, save, or
              turn selected videos into a source-backed message brief.
            </p>
            <p className="mb-7 text-[13px] leading-[1.7] text-muted">
              Need a different output from the same TikTok transcript? Open the{" "}
              <TrackedLink
                href="/tools"
                eventName="workflow_path_click"
                eventProps={{ source_page: "/", destination: "/tools", intent: "subtitle_tools", placement: "homepage_features" }}
                className="text-irislight underline decoration-iris/35 underline-offset-4"
              >
                free subtitle and audio tools
              </TrackedLink>
              , browse the{" "}
              <TrackedLink
                href="/use-cases"
                eventName="workflow_path_click"
                eventProps={{ source_page: "/", destination: "/use-cases", intent: "workflow_guides", placement: "homepage_features" }}
                className="text-irislight underline decoration-iris/35 underline-offset-4"
              >
                workflow and use-case guides
              </TrackedLink>
              , or read the{" "}
              <TrackedLink
                href="/blog"
                eventName="workflow_path_click"
                eventProps={{ source_page: "/", destination: "/blog", intent: "transcription_guides", placement: "homepage_features" }}
                className="text-irislight underline decoration-iris/35 underline-offset-4"
              >
                TikTok transcription blog
              </TrackedLink>
              .
            </p>
            <Button href="#top">Generate a TikTok transcript — Free</Button>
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
