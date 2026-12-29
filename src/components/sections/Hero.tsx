import Image from "next/image";
import { TrackedLink } from "@/components/TrackedLink";
import { TranscribeTool } from "@/components/TranscribeTool";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Modes } from "@/components/Modes";

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden px-4 pb-5 pt-5 sm:px-6 sm:pt-14 lg:pb-14">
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
        <div className="mb-4 flex justify-center">
          <SectionLabel withDot>Missed a word on the third replay?</SectionLabel>
        </div>

        <h1 className="h-display mx-auto mb-3 text-balance max-w-[1000px] text-4xl font-extrabold text-ink sm:text-5xl lg:text-[4rem]">
          Turn a TikTok link into an <span className="text-irislight">editable transcript</span>
        </h1>
        <p className="mx-auto mb-4 max-w-[650px] text-[15px] leading-relaxed text-body sm:text-lg">
          Use the free TikTok transcript generator with no login. Paste a public link, check the spoken words, then copy or download TXT. Up to three clips a day, five minutes each.
        </p>
        <Modes active="Transcript" />
        <div className="mx-auto max-w-[900px]">
          <TranscribeTool placeholder="Paste a link to a public TikTok video" />
        </div>
        <nav
          aria-label="Other sources"
          className="mt-3 flex flex-wrap justify-center gap-x-5 text-sm text-irislight"
        >
          <TrackedLink
            href="/instagram-transcript-generator"
            eventName="workflow_path_click"
            eventProps={{ intent: "instagram" }}
            className="inline-flex min-h-11 items-center hover:underline"
          >
            Transcribe an Instagram Reel
          </TrackedLink>
          <a href="#upload" className="inline-flex min-h-11 items-center hover:underline">
            Upload my audio
          </a>
          <a href="#example" className="inline-flex min-h-11 items-center hover:underline">
            Try an example ↓
          </a>
        </nav>
      </div>
    </section>
  );
}
