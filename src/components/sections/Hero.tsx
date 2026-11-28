import Image from "next/image";
import { TrackedLink } from "@/components/TrackedLink";
import { TranscribeTool } from "@/components/TranscribeTool";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { PLATFORMS } from "@/lib/site";

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden px-4 pb-20 pt-20 sm:px-6 sm:pt-24 lg:pb-24">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-20 h-[760px] sm:h-[900px]">
        <Image
          src="/hero-media-workspace.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-top opacity-50 sm:opacity-100"
        />
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[760px] bg-gradient-to-b from-canvas/15 via-canvas/20 to-canvas sm:h-[900px]" />

      <div className="relative z-10 mx-auto max-w-[1120px] text-center">
        <div className="mb-6 flex justify-center">
          <SectionLabel withDot>Free to use · No account needed</SectionLabel>
        </div>

        <h1 className="h-display mx-auto mb-5 max-w-[1000px] text-4xl font-extrabold text-ink sm:text-5xl lg:text-[4rem]">
          TikTok Transcript Generator.
          <br />
          <span className="text-irislight">Paste a link. Get the spoken words.</span>
        </h1>

        <p className="mx-auto mb-8 max-w-[700px] text-[17px] leading-[1.7] text-muted sm:text-lg">
          Turn a public TikTok into clean, editable text with timestamps when available. Copy the
          transcript or download TXT for free. Timed SRT/VTT exports are available with a minute pack
          or Pro; you can also audit the message or compare videos.
        </p>

        <p className="mx-auto mb-8 max-w-[700px] text-[15px] leading-[1.7] text-muted">
          This TikTok transcript generator is built for public videos you do not own — competitor
          clips, ads, hooks, tutorials, and interviews. The spoken words come back as a draft you
          can search, correct, and reuse, so a quote, caption, subtitle file, or client brief
          starts from what was actually said instead of a guess.
        </p>

        <div className="mx-auto max-w-[1080px]">
          <TranscribeTool />
        </div>

        <div className="mx-auto mt-5 flex max-w-[840px] flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[13px] text-muted sm:gap-x-6">
          <span>No account required</span>
          <span aria-hidden="true" className="hidden text-irislight/70 sm:inline">·</span>
          <span>Save only when you choose</span>
          <span aria-hidden="true" className="hidden text-irislight/70 sm:inline">·</span>
          <span>No credit card</span>
        </div>

        <nav
          aria-label="Choose a transcription workflow"
          className="mx-auto mt-5 flex max-w-[900px] flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[13px]"
        >
          <TrackedLink
            href="/tiktok-transcript-with-timestamps"
            eventName="workflow_path_click"
            eventProps={{
              source_page: "/",
              destination: "/tiktok-transcript-with-timestamps",
              intent: "timestamped_transcript",
              placement: "homepage_after_tool",
            }}
            className="text-irislight underline decoration-iris/35 underline-offset-4 transition-colors hover:text-body"
          >
            Get a timestamped transcript
          </TrackedLink>
          <TrackedLink
            href="/tiktok-script-extractor"
            eventName="workflow_path_click"
            eventProps={{
              source_page: "/",
              destination: "/tiktok-script-extractor",
              intent: "script_analysis",
              placement: "homepage_after_tool",
            }}
            className="text-irislight underline decoration-iris/35 underline-offset-4 transition-colors hover:text-body"
          >
            Use the TikTok script extractor
          </TrackedLink>
          <TrackedLink
            href="/translate-tiktok-video-to-english"
            eventName="workflow_path_click"
            eventProps={{
              source_page: "/",
              destination: "/translate-tiktok-video-to-english",
              intent: "translate_spoken_audio",
              placement: "homepage_after_tool",
            }}
            className="text-irislight underline decoration-iris/35 underline-offset-4 transition-colors hover:text-body"
          >
            Translate spoken TikTok to English
          </TrackedLink>
          <TrackedLink
            href="/batch"
            eventName="workflow_path_click"
            eventProps={{
              source_page: "/",
              destination: "/batch",
              intent: "evidence_comparison",
              placement: "homepage_after_tool",
            }}
            className="text-irislight underline decoration-iris/35 underline-offset-4 transition-colors hover:text-body"
          >
            Compare up to 3 free
          </TrackedLink>
          <TrackedLink
            href="/tools/mp3-to-text"
            eventName="workflow_path_click"
            eventProps={{
              source_page: "/",
              destination: "/tools/mp3-to-text",
              intent: "file_upload",
              placement: "homepage_after_tool",
            }}
            className="text-irislight underline decoration-iris/35 underline-offset-4 transition-colors hover:text-body"
          >
            Upload an audio file
          </TrackedLink>
        </nav>

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {PLATFORMS.map((p) => (
            <span
              key={p}
              className="inline-flex items-center gap-1.5 rounded-full border border-iris/[0.18] bg-iris/[0.06] px-3 py-[5px] text-xs font-medium text-[#c9d1d9]"
            >
              <span className="h-[5px] w-[5px] flex-shrink-0 rounded-full bg-iris" />
              {p}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
