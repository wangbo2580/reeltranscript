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
        <section className="relative overflow-hidden px-5 pb-10 pt-10 sm:pt-16">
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
        <aside className="mx-auto my-4 max-w-3xl rounded-xl border border-line bg-surface p-3 text-sm leading-6 text-body">
          <p>For written captions, copy the post description.</p>
          <div className="mt-2 flex flex-wrap gap-x-5 font-semibold text-irislight underline underline-offset-4">
            <Link className="inline-flex min-h-11 items-center" href="/instagram-transcript-generator">Convert Reels to text</Link>
            <Link className="inline-flex min-h-11 items-center" href="/tiktok-transcript-generator">Paste a TikTok URL</Link>
            <Link className="inline-flex min-h-11 items-center" href="/tools/mp3-to-text">Upload an audio file</Link>
          </div>
        </aside>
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
              can use timed results for translated SRT, bilingual SRT or WebVTT with eligible access.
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
                A supported audio file — the{" "}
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
                : editable text from uploaded audio. Extract the sound from a video first.
              </li>
              <li>
                <Link href="/tiktok-video-transcript-generator" className="text-irislight underline decoration-iris/35 underline-offset-4">
                  tiktok video transcript generator
                </Link>
                : turns a public TikTok link into the same editable transcript, then offers translated SRT, bilingual SRT or WebVTT when timing and access allow.
              </li>
            </ul>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
              Two more routes from this hub: the{" "}
              <Link href="/instagram-transcript-generator" className="text-irislight underline decoration-iris/35 underline-offset-4">
                instagram transcript generator
              </Link>{" "}
              transcribes public Instagram Reels straight from the link, and the{" "}
              <Link href="/tiktok-subtitle-downloader" className="text-irislight underline decoration-iris/35 underline-offset-4">
                TikTok subtitle downloader
              </Link>{" "}
              page offers free text. Timed SRT or VTT files require segment times and eligible export access.
            </p>

            <h3 className="mt-6 text-lg font-bold text-ink">A transcript you can check against a recording</h3>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
              Play the <Link href="/#example" className="text-irislight underline">original drawer recording</Link>.
              The second line starts at four seconds. These example SRT cues use hand-set ends to leave a pause.
              The source is synthetic speech created for this exercise.
            </p>
            <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-xl border border-line bg-surface p-4 font-mono text-sm text-body">
              {`1
00:00:00,000 --> 00:00:03,000
This divider looked right until I shut the drawer.

2
00:00:04,000 --> 00:00:07,000
The drawer is fifteen inches wide inside.

3
00:00:08,000 --> 00:00:10,300
Measure between the rails before you cut.`}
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
        <article className="legal-prose mx-auto max-w-3xl px-4 pb-16 pt-8">
          <h2>Choose a tool by looking at the first two lines</h2>
          <p>Open a copy of the file in a text editor. If the first line is WEBVTT and the next block contains times separated by an arrow, you probably have a WebVTT track. If you see an integer followed by a time range with commas before the milliseconds, you probably have SRT. If the first line begins with a speaker name and a sentence, look further down before assuming the document has timed cues.</p>
          <p>A transcript with a single time at the start of each paragraph provides useful navigation. It may lack the end of each sentence. A subtitle player needs to know when to remove each line as well as when to show it. Decide whether you need those ends before you remove any timing marks. Keep the original in a separate folder so you can return to it.</p>
          <p>If the item on your phone opens a video in a social app, use the public address route. An address copied from a private conversation may include a personal message. Paste only the video address. If you already have permission to use a local video, choose the audio extractor to separate the sound or use the video subtitle workflow for a caption project. A link pasted into a file picker cannot supply the recording.</p>
          <h2>Test a format conversion without losing timing</h2>
          <p>Copy the three drawer cues above into a plain file with the SRT extension. Keep the blank line between blocks. Open <Link href="/tools/srt-to-vtt">SRT to VTT</Link> and convert that sample. Check for the WebVTT header and a period before the milliseconds in each timestamp. The second line should still begin at four seconds, and the final instruction should remain at the end.</p>
          <p>Now convert the result back using <Link href="/tools/vtt-to-srt">VTT to SRT</Link>. Compare the words and time ranges instead of comparing the files byte for byte. A converter can rebuild cue numbers and change line endings. A missing sentence, a shifted start or a changed measurement would be a meaningful difference. Inspect those before applying the same conversion to a long recording.</p>
          <p>If your editor rejects the result, try opening it as ordinary text. A document saved with rich formatting may contain extra characters before the first cue. Check the actual extension too. A file manager that hides extensions can make a name ending in srt.txt look like a subtitle file. Save a plain UTF text copy and select the format the receiving editor expects.</p>
          <h2>Diagnose captions that appear at the wrong time</h2>
          <p>Listen for the first distinctive sound and note when its caption appears. Repeat this near the middle and near the end. Write down whether the text is early or late each time. If a speaker starts at ten seconds and the line appears at twelve, the line is two seconds late. To correct that example, move it earlier by two seconds and preview the result.</p>
          <p>A consistent difference across the entire video is a good reason to try the time shifter. Check the earliest cue before applying a negative offset. A caption scheduled before the beginning of the video may disappear or be shortened by the receiving player. Inspect the opening and closing lines after export even if the middle looks right.</p>
          <p>If the first cue is correct and the last is several seconds late, a single offset cannot fix both points. Check whether someone trimmed a section, replaced the introduction or changed playback speed. Identify the first sentence that no longer lines up. Preserve the section that already works and adjust only the affected ranges in an editor.</p>
          <h2>Repair cue structure before rewriting the words</h2>
          <p>Use the <Link href="/subtitle-validator">subtitle validator</Link> when a player skips a line. Check that every cue has a start earlier than its end and that the next block begins on a separate line. Two captions can overlap intentionally when speakers talk together. Listen to the exchange before removing an overlap just to make the warning disappear.</p>
          <p>For a reading exercise, give the sentence “Measure between the rails before you cut” two seconds on screen. That is seven words in two seconds. Giving it four seconds halves the number of words a viewer must read each second. Whether there is room to extend the cue depends on the next sentence and the picture. Check available time before shortening the spoken instruction.</p>
          <p>Use the <Link href="/subtitle-reading-speed">reading speed check</Link> to locate crowded passages. Then use the <Link href="/subtitle-line-breaker">line breaker</Link> to inspect where a phrase wraps. Keep the quantity and its unit together. A break after “fifteen” that leaves “inches” on the next screen makes the instruction harder to follow even when both words are correct.</p>
          <h2>Merge two parts of a longer recording</h2>
          <p>Look at the last cue of the first file and the first cue of the second. If both files start near zero, they may be separate exports of consecutive chapters. Find the exact point where the second chapter begins in the final video. The last visible caption in chapter one may end several seconds before the cut. Using its end as the join point would erase that silence.</p>
          <p>If the second file already uses the full video timeline, adding the chapter duration again would push its words too far forward. Compare the first sentence after the join with the recording. Listen for a sentence repeated at the boundary. Editors sometimes leave a little overlap in both audio exports to make the cut easier to find. Keep only the occurrence that belongs to the final version.</p>
          <p>Two language tracks for the same scene represent a different task. Pair the matching ideas in the <Link href="/bilingual-subtitle-maker">bilingual subtitle maker</Link> and inspect the timing of each pair. A translation may combine two short sentences into one. Matching by row number alone can put a correct translation under the wrong speaker.</p>
          <h2>Decide which copy to deliver</h2>
          <p>A writer who needs a searchable quotation can use plain text. A reviewer who needs to add comments may prefer an editable document. A person checking a fixed layout can use a PDF. A player needs timed captions in a supported format. Sending a PDF to the player or an unedited cue list to the writer creates work even when every word is right.</p>
          <p>For a transcript without timestamps, open the matching SRT or VTT text tool and inspect how it handles repeated lines. Some captions reveal a sentence a few words at a time. Removing the timecodes can leave several partial copies. Compare each repetition with the audio before deleting it. A speaker can repeat a phrase for emphasis, and an automatic cleanup cannot always tell the difference.</p>
          <p>Before delivery, open the saved file in the destination application and inspect one accented name, one number and the last spoken sentence. Then check the file on a narrow screen. A subtitle that fits on the desktop may cover the object being described on a phone. Keep the timed master until you have checked the file that the viewer will actually receive.</p>
        </article>
      </main>
      <Footer />
    </>
  );
}
