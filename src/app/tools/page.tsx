import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { FUNNEL_TOOLS } from "@/lib/funnel-tools";

const LAUNCH_TOOL_SLUGS = new Set([
  "srt-to-txt",
  "srt-to-vtt",
  "vtt-to-txt",
  "vtt-to-srt",
  "srt-to-word",
  "vtt-to-word",
  "srt-to-pdf",
  "vtt-to-pdf",
  "subtitle-converter",
  "srt-editor",
  "mp3-to-text",
  "audio-extractor",
  "video-to-mp3",
  "remove-timestamps-from-transcript",
  "merge-srt-files",
  "srt-time-shifter",
]);

const TOOLS_TITLE = "Free Video & Subtitle Tools";
const TOOLS_DESCRIPTION =
  "Free in-browser tools for creators: extract audio from video, convert subtitles (SRT/VTT/TXT), edit captions, and transcribe audio to text. No signup.";

export const metadata: Metadata = {
  title: TOOLS_TITLE,
  description: TOOLS_DESCRIPTION,
  alternates: { canonical: "/tools" },
  openGraph: {
    type: "website",
    title: TOOLS_TITLE,
    description: TOOLS_DESCRIPTION,
    url: "/tools",
  },
  twitter: {
    card: "summary_large_image",
    title: TOOLS_TITLE,
    description: TOOLS_DESCRIPTION,
  },
};

export default function ToolsIndexPage() {
  return (
    <>
      <Header />
      <main id="top">
        <section className="relative overflow-hidden px-6 pb-[56px] pt-[88px]">
          <div className="glow-hero" />
          <div className="relative z-10 mx-auto max-w-[680px] text-center">
            <div className="mb-5 flex justify-center">
              <SectionLabel>Free Tools</SectionLabel>
            </div>
            <h1 className="h-display mb-4 text-[2rem] font-extrabold text-ink sm:text-[2.6rem]">
              Free Video &amp; Subtitle <span className="text-irislight">Tools</span>
            </h1>
            <p className="mx-auto max-w-[480px] text-[17px] leading-[1.7] text-muted">
              Quick, private, in-browser utilities for creators — or use the free{" "}
              <Link href="/" className="text-irislight underline decoration-iris/35 underline-offset-4">
                TikTok transcript generator
              </Link>{" "}
              to turn a public video link into editable text with AI.
            </p>
          </div>
        </section>

        <section className="px-6 pb-[80px]">
          <div className="mx-auto grid max-w-[900px] grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FUNNEL_TOOLS.filter((tool) => LAUNCH_TOOL_SLUGS.has(tool.slug)).map((t) => (
              <Link
                key={t.slug}
                href={`/tools/${t.slug}`}
                className="block rounded-xl border border-line bg-surface p-5 transition-colors hover:border-iris"
              >
                <div className="mb-1.5 text-[15px] font-semibold text-body">{t.label}</div>
                <div className="text-[13px] leading-[1.6] text-muted">{t.cardDesc}</div>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
