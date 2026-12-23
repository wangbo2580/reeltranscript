import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { SubtitleCheck } from "@/components/CheckTools";

const path = "/subtitle-validator";
const title = "SRT Checker & WebVTT Subtitle Validator";
const description =
  "Check SRT or WebVTT subtitles for bad timestamps, overlap and missing text. Jump to each line, edit, recheck and download a CSV report in your browser.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { title, description, url: path },
};

export default function SubtitleValidator() {
  return (
    <>
      <Header />
      <main id="top">
        <section className="relative overflow-hidden px-4 pb-10 pt-14">
          <div className="glow-hero" />
          <div className="relative z-10 mx-auto max-w-3xl">
            <div className="mb-4 flex justify-center">
              <SectionLabel>Free browser tool</SectionLabel>
            </div>
            <h1 className="h-display text-center text-3xl font-extrabold text-ink sm:text-[2.6rem]">
              SRT Checker &amp; <span className="text-irislight">WebVTT Validator</span>
            </h1>
            <p className="mx-auto mb-7 mt-4 max-w-xl text-center leading-7 text-body">
              Find timing errors, overlaps and empty captions. Edit a flagged line and recheck it. Your
              subtitle file stays in this browser.
            </p>
            <SubtitleCheck />
          </div>
        </section>
        <article className="legal-prose mx-auto max-w-3xl px-5 pb-20">
          <h2>How to fix an overlapping subtitle</h2>
          <p>
            Try the sample. Line 6 starts at 2.500 seconds while the cue on line 2 ends at 3.000 seconds.
            Select the warning to jump to line 6. If the voices should follow each other, change the second
            start to <code>00:00:03,000</code> and recheck. Keep intentional overlaps for simultaneous speech.
          </p>
          <h2>Which checks are included?</h2>
          <p>
            Open a UTF-8 file up to 1 MiB and 20,000 lines. For pasted text, auto detection looks for WEBVTT
            on line one. Select WebVTT manually if that header is missing. Use a decimal point in VTT and a
            comma in SRT.
          </p>
          <p>
            Check cue numbers in SRT, time order, duration, blank lines and missing text. The CSV contains
            line references and advice without caption text. This check cannot judge speech sync, translation
            quality or every player’s styling rules.
          </p>
          <p>
            For longer edits, use the <Link href="/tools/srt-editor">SRT editor</Link>. If every line is late
            by the same amount, <Link href="/tools/srt-time-shifter">shift the SRT timing</Link>. Browse{" "}
            <Link href="/tools">all subtitle tools</Link> or{" "}
            <Link href="/#upload">transcribe your audio</Link> if you have no text yet.
          </p>
        </article>
      </main>
      <Footer />
    </>
  );
}
