import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ToolLanding } from "@/components/sections/ToolLanding";
import { SubtitleConvertTool } from "@/components/tools/SubtitleConvertTool";
import { FileTranscribeTool } from "@/components/tools/FileTranscribeTool";
import { AudioExtractTool } from "@/components/tools/AudioExtractTool";
import { SubtitleMergeTool } from "@/components/tools/SubtitleMergeTool";
import { SubtitleShiftTool } from "@/components/tools/SubtitleShiftTool";
import { TranscriptCleanupTool } from "@/components/tools/TranscriptCleanupTool";
import { FUNNEL_TOOLS, getTool, type FunnelTool } from "@/lib/funnel-tools";
import { TOOL_RELATED_LINKS } from "@/lib/seo-pages";

const INDEXED_TOOLS = new Set([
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

type ConverterSection = {
  heading: string;
  paragraphs: string[];
  link?: { href: string; label: string };
};

// Growth plan 2026-12-18 (strat-2026-12-18-a3397245): English converter sections
// rendered only on /tools/subtitle-converter. TXT-specific teaching and the CC BY
// example stay on the dedicated /tools/srt-to-txt page; this page links there.
const SUBTITLE_CONVERTER_SECTIONS: ConverterSection[] = [
  {
    heading: "Online Subtitle Converter",
    paragraphs: [
      "This online subtitle converter parses an SRT or VTT file once, in your browser, and lets you switch the output between TXT, SRT, VTT, Word DOCX, and a printable PDF without redoing anything. Choose a file with the button above or paste subtitle text into the input; the result appears immediately, and every conversion runs locally, so your file never leaves your device.",
    ],
  },
  {
    heading: "Which output keeps timing — and which drops it",
    paragraphs: [
      "SRT and VTT keep the original timecodes, so you can convert between the two subtitle formats and the timing stays in sync with the video.",
      "TXT, Word DOCX, and PDF drop cue numbers and timecodes and keep only the spoken text, in the original order, with blank lines between cues — a readable transcript instead of timed captions. Switching the output format re-renders from the same parsed cues, so the underlying text and timing are never altered.",
    ],
  },
  {
    heading: "Only have a video? Transcribe first, then convert",
    paragraphs: [
      "If your source is a video without a subtitle file, create the transcript first. A public TikTok link can be transcribed on the homepage with timestamps; a local audio or video file can be uploaded to the MP3 to text tool. Once the transcript exists as SRT or VTT, come back here to convert it to Word, PDF, TXT, or the other subtitle format.",
    ],
    link: { href: "/tools/mp3-to-text", label: "Transcribe an audio or video file" },
  },
  {
    heading: "Need clean text? Open the SRT to TXT converter",
    paragraphs: [
      "When plain text is the only output you need, the dedicated SRT to TXT page is the faster entry: fewer options, a worked before/after example, and step-by-step answers about what survives the conversion.",
    ],
    link: { href: "/tools/srt-to-txt", label: "SRT to TXT converter" },
  },
];

const SUBTITLE_CONVERTER_FAQS: { q: string; a: string }[] = [
  {
    q: "Are my subtitle files uploaded anywhere?",
    a: "No. Parsing and conversion happen entirely in your browser, so the file never leaves your device.",
  },
  {
    q: "Which output formats does the converter support?",
    a: "TXT, SRT, VTT, Word DOCX, and a printable PDF. SRT and VTT preserve the original timing; the other formats are plain transcripts.",
  },
  {
    q: "Does the TXT output keep timestamps?",
    a: "No. TXT strips cue numbers and timecodes and keeps only the spoken text. If clean text is all you need, the SRT to TXT converter is the more direct tool.",
  },
  {
    q: "Can I convert VTT to SRT and back?",
    a: "Yes. Both directions keep each cue's start and end time, so the converted file remains in sync with the video.",
  },
];

// One short hint rendered directly under the H1 on /tools/subtitle-converter.
const SUBTITLE_CONVERTER_HINT =
  "Paste an SRT or VTT file below, then switch the output between Word, PDF, TXT, and the other subtitle format — everything runs in your browser, nothing uploads.";

// Growth plan 2026-12-18 (strat-2026-12-18-8ee6c71d): exact page title and meta
// description for /tools/subtitle-converter.
const SUBTITLE_CONVERTER_META = {
  title: "SRT/VTT Subtitle Converter — to Word & PDF | ReelTranscript",
  description:
    "Convert SRT or VTT to Word DOCX, PDF, or the other subtitle format in your browser — free, private, no upload. Clean TXT? Use the SRT to TXT converter.",
};

type Params = { params: Promise<{ tool: string }> };

export function generateStaticParams() {
  return FUNNEL_TOOLS.filter((t) => t.slug !== "extract-audio-from-video").map((t) => ({
    tool: t.slug,
  }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { tool } = await params;
  const t = getTool(tool);
  if (!t) return {};
  const isSubtitleConverter = t.slug === "subtitle-converter";
  const meta = isSubtitleConverter ? SUBTITLE_CONVERTER_META : t.meta;
  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical: `/tools/${t.slug}` },
    robots: INDEXED_TOOLS.has(t.slug) ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      title: isSubtitleConverter ? meta.title : `${meta.title} | ReelTranscript`,
      description: meta.description,
      url: `/tools/${t.slug}`,
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.description,
    },
  };
}

function renderTool(t: FunnelTool): React.ReactNode {
  switch (t.type) {
    case "srt-to-txt":
    case "srt-to-vtt":
    case "vtt-to-txt":
    case "vtt-to-srt":
    case "srt-to-word":
    case "vtt-to-word":
    case "srt-to-pdf":
    case "vtt-to-pdf":
    case "subtitle-converter":
    case "srt-editor":
      return <SubtitleConvertTool mode={t.type} bridge={t.bridge} />;
    case "remove-timestamps-from-transcript":
      return <TranscriptCleanupTool bridge={t.bridge} />;
    case "merge-srt-files":
      return <SubtitleMergeTool bridge={t.bridge} />;
    case "srt-time-shifter":
      return <SubtitleShiftTool bridge={t.bridge} />;
    case "mp3-to-text":
      return <FileTranscribeTool />;
    case "audio-extractor":
    case "video-to-mp3":
      return <AudioExtractTool slug={t.slug} bridge={t.bridge} />;
  }
}

export default async function ToolPage({ params }: Params) {
  const { tool } = await params;
  const t = getTool(tool);
  if (!t) notFound();

  const isSubtitleConverter = t.slug === "subtitle-converter";
  const relatedLinks = TOOL_RELATED_LINKS[t.slug];

  return (
    <>
      <div id="converter-tool">
        <ToolLanding
          slug={t.slug}
          h1={t.hero.h1}
          h1Accent={t.hero.h1Accent}
          subhead={isSubtitleConverter ? SUBTITLE_CONVERTER_HINT : t.hero.subhead}
          steps={t.steps}
          sections={isSubtitleConverter ? [] : t.sections}
          faqs={isSubtitleConverter ? [] : t.faqs}
          tool={t.slug === "srt-editor" ? (
            <>
              <p className="mb-4 text-sm text-muted">
                Trouble importing captions? <Link className="text-irislight underline" href="/subtitle-validator">Check SRT timestamps and line numbers</Link>
              </p>
              {renderTool(t)}
            </>
          ) : renderTool(t)}
        />
      </div>
      {isSubtitleConverter && (
        <section aria-label="Subtitle converter guide" className="mx-auto w-full max-w-3xl px-4 pb-20">
          {SUBTITLE_CONVERTER_SECTIONS.map((s) => (
            <div key={s.heading} className="mt-12">
              <h2 className="text-lg font-semibold text-ink sm:text-xl">{s.heading}</h2>
              {s.paragraphs.map((p) => (
                <p key={p.slice(0, 16)} className="mt-3 text-[15px] leading-[1.75] text-body">
                  {p}
                </p>
              ))}
              {s.link && (
                <p className="mt-3 text-[15px]">
                  <Link
                    href={s.link.href}
                    className="font-medium text-irislight underline hover:text-iris"
                  >
                    {s.link.label}
                  </Link>
                </p>
              )}
            </div>
          ))}
          <div className="mt-12">
            <h2 className="text-lg font-semibold text-ink sm:text-xl">FAQ</h2>
            {SUBTITLE_CONVERTER_FAQS.map((f) => (
              <div key={f.q} className="mt-4">
                <h3 className="text-[15px] font-semibold text-ink">{f.q}</h3>
                <p className="mt-1.5 text-[15px] leading-[1.75] text-body">{f.a}</p>
              </div>
            ))}
          </div>
        </section>
      )}
      {relatedLinks && relatedLinks.length > 0 && (
        <section aria-label="Related links" className="mx-auto w-full max-w-3xl px-4 pb-20">
          <h2 className="text-lg font-semibold text-ink sm:text-xl">Related tools</h2>
          <ul className="mt-3 space-y-2 text-[15px]">
            {relatedLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="font-medium text-irislight underline hover:text-iris"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
