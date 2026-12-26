import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { FUNNEL_TOOLS } from "@/lib/funnel-tools";
import { SEARCH_INTENTS } from "@/lib/search-intents";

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
              Convert and repair subtitle files in your browser, or use AI transcription for audio files and public video links. Start with the free{" "}
              <Link href="/" className="text-irislight underline decoration-iris/35 underline-offset-4">
                TikTok transcript generator
              </Link>{" "}
              to turn a public TikTok link into editable text. Jump straight to a conversion:{" "}
              <Link href="/tools/mp3-to-text" className="text-irislight underline decoration-iris/35 underline-offset-4">
                mp3 to text
              </Link>
              ,{" "}
              <Link href="/tools/srt-to-txt" className="text-irislight underline decoration-iris/35 underline-offset-4">
                srt to txt
              </Link>
              , or{" "}
              <Link href="/tools/vtt-to-txt" className="text-irislight underline decoration-iris/35 underline-offset-4">
                vtt to txt
              </Link>
              .
            </p>
            <Link href="/video-to-srt" className="mr-4 mt-4 inline-block text-irislight underline">Create SRT subtitles from a video file</Link>
            <Link href="/subtitle-validator" className="mt-4 inline-block text-irislight underline">Check an SRT or WebVTT file for errors</Link>
          </div>
        </section>

        {/* Growth plan 2026-12-17 (strat-2026-12-17-cec02675): answer-first
            "tiktok transcription" block. Dispatches to the four in-site tool
            pages; no pricing, no paid upsell. */}
        <section className="px-6 pb-12" aria-labelledby="tiktok-transcription-answer">
          <div className="mx-auto max-w-[900px] rounded-2xl border border-iris/25 bg-overlay p-5 sm:p-6">
            <h2 id="tiktok-transcription-answer" className="text-xl font-bold text-ink">
              How TikTok transcription works here
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
              TikTok transcription on this site turns the spoken audio of one public TikTok video
              into editable text. Paste the video link into the{" "}
              <Link href="/tiktok-transcript-generator" className="text-irislight underline decoration-iris/35 underline-offset-4">
                TikTok transcript generator
              </Link>
              ; the tool fetches the public audio, detects the language, and returns the words as
              transcript text you can review and correct before exporting anything. When the job
              needs subtitle files rather than plain notes, the{" "}
              <Link href="/tiktok-video-transcript-generator" className="text-irislight underline decoration-iris/35 underline-offset-4">
                free TikTok video transcript generator
              </Link>{" "}
              exports the same result as translated SRT, bilingual SRT, or WebVTT.
            </p>

            <h3 className="mt-6 text-lg font-bold text-ink">
              Pick your input: video link, audio file, or subtitles
            </h3>
            <ul className="mt-2 max-w-2xl list-disc space-y-1 pl-5 text-sm leading-6 text-muted">
              <li>
                A public TikTok video link — the{" "}
                <Link href="/tiktok-transcript-generator" className="text-irislight underline decoration-iris/35 underline-offset-4">
                  TikTok transcript generator
                </Link>{" "}
                transcribes the spoken audio straight from the URL.
              </li>
              <li>
                A local audio or video file — the{" "}
                <Link href="/tools/mp3-to-text" className="text-irislight underline decoration-iris/35 underline-offset-4">
                  mp3 to text
                </Link>{" "}
                transcriber uploads the file and returns editable text.
              </li>
              <li>
                Existing subtitle files — the SRT and VTT converters and repair utilities below
                retime, merge, or strip timestamps instead of re-transcribing.
              </li>
            </ul>

            <h3 className="mt-6 text-lg font-bold text-ink">What each tool outputs</h3>
            <ul className="mt-2 max-w-2xl list-disc space-y-1 pl-5 text-sm leading-6 text-muted">
              <li>
                <Link href="/tiktok-transcript-generator" className="text-irislight underline decoration-iris/35 underline-offset-4">
                  TikTok transcript generator
                </Link>
                : editable transcript text with TXT copy and download, plus a timestamped view
                when segment timing is available.
              </li>
              <li>
                <Link href="/tiktok-subtitle-downloader" className="text-irislight underline decoration-iris/35 underline-offset-4">
                  TikTok subtitle downloader
                </Link>
                : SRT or VTT caption files generated from the speech, with a plain-text option.
              </li>
              <li>
                <Link href="/tiktok-translator" className="text-irislight underline decoration-iris/35 underline-offset-4">
                  TikTok translator
                </Link>
                : translated text beside the source transcript, exported as translated or
                bilingual subtitles.
              </li>
              <li>
                <Link href="/tools/mp3-to-text" className="text-irislight underline decoration-iris/35 underline-offset-4">
                  mp3 to text
                </Link>
                : plain editable text from an uploaded audio or video file.
              </li>
              <li>
                <Link href="/tiktok-video-transcript-generator" className="text-irislight underline decoration-iris/35 underline-offset-4">
                  tiktok video transcript generator
                </Link>
                : turns a public TikTok link into the same editable transcript, then exports it as
                translated SRT, bilingual SRT, or WebVTT.
              </li>
            </ul>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
              Two more routes from this hub: the{" "}
              <Link href="/instagram-transcript-generator" className="text-irislight underline decoration-iris/35 underline-offset-4">
                instagram transcript generator
              </Link>{" "}
              transcribes public Instagram Reels straight from the link, and the{" "}
              <Link href="/tiktok-subtitle-downloader" className="text-irislight underline decoration-iris/35 underline-offset-4">
                tiktok subtitle download free
              </Link>{" "}
              page turns one public TikTok link directly into SRT or VTT caption files.
            </p>

            <h3 className="mt-6 text-lg font-bold text-ink">A real transcript snippet with source credited</h3>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
              Source and licence: <em>Sintel</em> (2010), the Blender Foundation&apos;s open
              movie, released under CC BY 3.0 (creativecommons.org/licenses/by/3.0). Its official
              subtitle file can be freely downloaded and redistributed with attribution. The
              excerpt below shows the caption format a transcription produces:
            </p>
            <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-xl border border-line bg-surface p-4 font-mono text-[12.5px] leading-[1.6] text-body">
              {`1
00:00:09,000 --> 00:00:12,400
她沿着山路一直往北走。

2
00:00:12,900 --> 00:00:16,200
风越来越冷，她把斗篷裹得更紧。`}
            </pre>
          </div>
        </section>

        <section className="px-6 pb-12" aria-labelledby="video-link-workflows">
          <div className="mx-auto max-w-[900px] rounded-2xl border border-iris/25 bg-overlay p-5 sm:p-6">
            <h2 id="video-link-workflows" className="text-lg font-bold text-ink">
              Have a public TikTok link instead of a file?
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
              The utilities below work with audio, video, or subtitle files. For a public TikTok URL, choose the
              result you actually need; you can review the words before continuing to an audit.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Link href={SEARCH_INTENTS.transcriptGenerator.owner} className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-iris">
                <span className="block text-sm font-bold text-ink">Get the spoken words</span>
                <span className="mt-1 block text-xs leading-5 text-muted">Open the TikTok transcript generator for editable text and timestamps when available.</span>
              </Link>
              <Link href={SEARCH_INTENTS.scriptExtractor.owner} className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-iris">
                <span className="block text-sm font-bold text-ink">Inspect the spoken script</span>
                <span className="mt-1 block text-xs leading-5 text-muted">Use the TikTok script extractor to review Hook, Problem, Proof, and CTA against the source.</span>
              </Link>
              <Link href={SEARCH_INTENTS.translateToEnglish.owner} className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-iris">
                <span className="block text-sm font-bold text-ink">Translate the spoken audio</span>
                <span className="mt-1 block text-xs leading-5 text-muted">Review the source and English text together, then export bilingual subtitles when timestamps are available.</span>
              </Link>
              <Link href="/tiktok-script-generator" className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-iris">
                <span className="block text-sm font-bold text-ink">Generate a video script</span>
                <span className="mt-1 block text-xs leading-5 text-muted">Turn a public TikTok link into a transcript and a ready-to-edit script draft.</span>
              </Link>
              <Link href="/translate-tiktok-from-russian" className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-iris">
                <span className="block text-sm font-bold text-ink">Translate a Russian TikTok</span>
                <span className="mt-1 block text-xs leading-5 text-muted">Follow the step-by-step guide to transcribe Russian speech into English text.</span>
              </Link>
              <Link href="/tiktok-transcript-extractor" className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-iris">
                <span className="block text-sm font-bold text-ink">TikTok transcript extractor</span>
                <span className="mt-1 block text-xs leading-5 text-muted">Get clean, editable spoken text from any public TikTok link — free, online, no signup.</span>
              </Link>
            </div>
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
          <div className="mx-auto mt-8 max-w-[900px] rounded-2xl border border-iris/25 bg-overlay p-5 sm:p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-irislight">Subtitle repair workflow</p>
            <h2 className="mt-2 text-xl font-bold text-ink">Clean, combine, or re-sync an existing subtitle file</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
              These tasks do not generate a new transcript. Choose the exact repair you need so the source timing and text remain under your control.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Link href="/tools/remove-timestamps-from-transcript" className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-iris">
                <span className="text-sm font-bold text-ink">Remove timestamps</span>
                <span className="mt-1 block text-xs leading-5 text-muted">Keep readable transcript text and discard timing controls.</span>
              </Link>
              <Link href="/tools/merge-srt-files" className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-iris">
                <span className="text-sm font-bold text-ink">Merge SRT files</span>
                <span className="mt-1 block text-xs leading-5 text-muted">Combine consecutive parts or tracks and rebuild cue numbers.</span>
              </Link>
              <Link href="/tools/srt-time-shifter" className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-iris">
                <span className="text-sm font-bold text-ink">Shift subtitle timing</span>
                <span className="mt-1 block text-xs leading-5 text-muted">Move every cue earlier or later by one precise offset.</span>
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
