import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { AudioExtractTool } from "@/components/tools/AudioExtractTool";

const path = "/video-to-srt";
const title = "Video to SRT Subtitle Generator";
const description = "Extract audio from a local video, listen before uploading, and get a timed transcript. SRT export requires Pro or an eligible minute-credit job.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { title, description, url: path },
};

export default function Page() {
  return (
    <>
      <Header />
      <main id="top">
        <section className="relative overflow-hidden px-4 pb-10 pt-14">
          <div className="glow-hero" />
          <div className="relative z-10 mx-auto max-w-3xl">
            <div className="mb-4 flex justify-center"><SectionLabel>Subtitle workflow</SectionLabel></div>
            <h1 className="h-display text-center text-3xl font-extrabold text-ink sm:text-[2.6rem]">{title}</h1>
            <p className="mx-auto mb-7 mt-4 max-w-xl text-center leading-7 text-body">Preview the audio locally first. Upload only when you’re ready. SRT export requires timecodes and Pro or an eligible minute-credit job.</p>
            <AudioExtractTool slug="video-to-srt" bridge={{
              line: "Check timing before importing your captions.",
              ctaHref: "/subtitle-validator",
              ctaLabel: "Validate an SRT file",
            }} />
          </div>
        </section>
        <article className="prose-reel mx-auto max-w-3xl space-y-4 px-4 pb-16 leading-7 text-body [&_a]:text-irislight [&_a]:underline">
          <h2 className="text-xl font-semibold text-ink">From a video file to timed captions</h2>
          <p>Use a video you have permission to process. The browser extracts the first audio track as a 128 kbps MP3. Play it before sending. If the dialogue is missing, <Link href="/guides/instagram-reels-no-audio">check the track</Link> or try a different export.</p>
          <p>Audio uploads are limited to 8 MB on Free and 80 MB on Pro. The server checks your allowance. A text-only transcript can be copied or saved as TXT. SRT needs start and end times for each cue.</p>
          <p>After export, import the SRT alongside the original video. Compare the first and last lines with the voice, then <Link href="/subtitle-validator">check overlapping cues</Link> or <Link href="/tools/srt-editor">edit the timing</Link>. For audio only, use the <Link href="/tools/audio-extractor">audio extractor</Link>.</p>
        </article>
      </main>
      <Footer />
    </>
  );
}
