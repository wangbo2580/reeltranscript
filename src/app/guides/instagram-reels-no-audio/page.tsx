import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { AudioExtractTool } from "@/components/tools/AudioExtractTool";

const path = "/guides/instagram-reels-no-audio";
const title = "Instagram Reel Has No Audio? Check the Soundtrack";
const description = "Check a local video for an audio track, silence or a decoding error. Play the extracted sound and choose a recovery step before transcribing.";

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
            <div className="mb-4 flex justify-center"><SectionLabel>Local audio check</SectionLabel></div>
            <h1 className="h-display text-center text-3xl font-extrabold text-ink sm:text-[2.6rem]">{title}</h1>
            <p className="mx-auto mb-7 mt-4 max-w-xl text-center leading-7 text-body">Check the first audio track on your device. Your file stays in this tab. Listen to confirm whether anyone speaks.</p>
            <AudioExtractTool slug="instagram-reels-no-audio" bridge={{
              line: "Check timing before importing your captions.",
              ctaHref: "/subtitle-validator",
              ctaLabel: "Validate an SRT file",
            }} />
          </div>
        </section>
        <article className="prose-reel mx-auto max-w-3xl space-y-4 px-4 pb-16 leading-7 text-body [&_a]:text-irislight [&_a]:underline">
          <h2 className="text-xl font-semibold text-ink">The Reel plays online but the file is silent</h2>
          <p>Compare the saved file with the original edit. If the voice is audible only in Instagram, use a recording you have permission to use or export the voiceover from your editor. This check cannot restore a missing track.</p>
          <p>The checker looks at the first audio stream. It flags a very quiet track if the decoded mono peak stays at or below 0.1% of full scale. A music bed can pass that check. Listen to the first spoken sentence and the ending before using a transcription allowance.</p>
          <p>For a public post with speech, use the <Link href="/instagram-transcript-generator">Instagram transcript tool</Link>. For a blocked link, <Link href="/instagram-transcript-not-working">check the Reel address</Link>. For a local video with a clear voice, <Link href="/video-to-srt">prepare subtitles</Link>.</p>
        </article>
      </main>
      <Footer />
    </>
  );
}
