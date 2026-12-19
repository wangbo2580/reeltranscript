import Link from "next/link";
import { TrackedLink } from "@/components/TrackedLink";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { SEO_CARDS } from "@/lib/seo-pages";
import {
  getTool,
  TOOL_CARDS,
  type ToolStep,
  type ToolSection,
  type ToolFaq,
} from "@/lib/funnel-tools";
import { PUBLIC_FEATURES } from "@/lib/site";
import { safeJsonLd } from "@/lib/json-ld";
import { toolJsonLd } from "@/lib/tool-json-ld";
import { cuesToPlainText, parseSubtitles } from "@/lib/subtitles";

type Props = {
  slug: string;
  h1: string;
  h1Accent: string;
  subhead: string;
  steps: ToolStep[];
  sections: ToolSection[];
  faqs: ToolFaq[];
  tool: React.ReactNode; // the specific client tool component
};

// Pro value anchors — shown on every free tool page so funnel visitors see what
// paying unlocks (counters the "free-tool tourist" conversion gap).
const VALUE_ANCHORS = [
  "Accurate AI transcription",
  "Files up to 60 minutes",
  ".srt and .vtt subtitles with timestamps",
  "30+ languages",
  "Batch workspace for up to 10 URLs",
  "Unlimited saved transcript Library",
];

const LAUNCH_TOOL_HREFS = new Set([
  "/tools/srt-to-txt",
  "/tools/srt-to-vtt",
  "/tools/vtt-to-txt",
  "/tools/vtt-to-srt",
  "/tools/srt-to-word",
  "/tools/vtt-to-word",
  "/tools/srt-to-pdf",
  "/tools/vtt-to-pdf",
  "/tools/subtitle-converter",
  "/tools/srt-editor",
  "/tools/mp3-to-text",
  "/tools/audio-extractor",
  "/tools/video-to-mp3",
  "/tools/remove-timestamps-from-transcript",
  "/tools/merge-srt-files",
  "/tools/srt-time-shifter",
]);

const SINTEL_SAMPLE = `1
00:00:01,000 --> 00:00:03,500
This blade has
a dark past.

2
00:00:04,000 --> 00:00:07,000
It has shed much innocent blood.`;

function SrtTextExample() {
  const txt = cuesToPlainText(parseSubtitles(SINTEL_SAMPLE));
  const blockClass = "overflow-x-auto whitespace-pre rounded-lg border border-linesub bg-canvas p-3 text-sm";
  return (
    <section aria-labelledby="srt-text-example">
      <h2 id="srt-text-example">SRT to text: before and after</h2>
      <p>
        Dialogue from <a href="https://durian.blender.org/">Sintel</a> by the Blender Foundation and the Durian team.
        The film’s <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0 license</a> permits commercial reuse with attribution.
        The timing and line breaks below are adapted for this example.
      </p>
      <h3>SRT input</h3>
      <pre className={blockClass}>{SINTEL_SAMPLE}</pre>
      <p><a href={`data:text/plain;charset=utf-8,${encodeURIComponent(SINTEL_SAMPLE)}`} download="sintel-example.srt">Download the example .srt</a> or paste the block above.</p>
      <h3>TXT output</h3>
      <pre className={blockClass}>{txt}</pre>
      <p>The line break after “has” becomes a space. A single newline separates the two captions, with no blank line between them.</p>
      <p>The words stay in file order: the caption about the blade comes first, followed by the caption about the blood. Cue numbers and timecodes are gone.</p>
    </section>
  );
}

function SrtTextGuide() {
  return (
    <>
      <section aria-labelledby="srt-text-removed">
        <h2 id="srt-text-removed">What is removed when you convert srt to txt</h2>
        <p>
          Whether you searched for “convert srt to txt”, “srt to plain text”, or “extract text from srt”, you want the same thing: the spoken words without the subtitle scaffolding. Four kinds of content are removed, and nothing spoken is lost:
        </p>
        <ul>
          <li>Cue numbers (1, 2, 3…) — bookkeeping for subtitle players, noise in prose.</li>
          <li>Timecodes such as 00:00:01,000 --&gt; 00:00:03,500 — the start and end time of each caption.</li>
          <li>The blank lines that separate cues — replaced by a single line break between spoken passages.</li>
          <li>Line breaks inside a cue — a caption wrapped over two lines is joined with a space so sentences read naturally.</li>
        </ul>
        <p>Wording, order, and punctuation all survive exactly as they were in the file.</p>
      </section>
      <section aria-labelledby="srt-text-keep-timecodes">
        <h2 id="srt-text-keep-timecodes">When to keep the timecodes instead</h2>
        <p>
          Plain text is the right output for reading, quoting, editing, or drafting an article. Keep the timecodes whenever the result must stay in sync with the video: playable subtitles, timed translations, or caption edits you plan to re-import. In those cases do not strip the timing — open the original file in the <Link href="/tools/subtitle-converter">subtitle converter</Link> and choose SRT or VTT as the output, which carries every start and end time across untouched.
        </p>
      </section>
      <section aria-labelledby="srt-text-back-to-subtitles">
        <h2 id="srt-text-back-to-subtitles">From plain text back to subtitles</h2>
        <p>
          A .txt file carries no timing, so it cannot be converted directly back into a subtitle file — the timestamps have to be regenerated from the source. If you still have the original audio or video, upload it to the <Link href="/tools/mp3-to-text">mp3 to text</Link> tool and export the transcript as SRT or VTT with fresh timestamps.
          {PUBLIC_FEATURES.translator && (
            <> For TikTok videos, the <Link href="/tiktok-translator">TikTok translator</Link> rebuilds a timed, translated script from the link.</>
          )}
        </p>
        <p>
          Once you hold an SRT or VTT again, the <Link href="/tools/subtitle-converter">subtitle converter</Link> switches it to any other subtitle or document format without retiming.
        </p>
      </section>
    </>
  );
}

const SRT_TEXT_FAQS: ToolFaq[] = [
  { q: "Does the TXT keep the original line breaks?", a: "Not exactly. Line breaks inside a cue are joined with a space so each passage reads as one line, and the blank lines between cues are removed — a single line break remains between captions. Paragraph breaks you made yourself in an editor are not preserved." },
  { q: "What happens to speaker labels?", a: "The converter treats every line inside a cue as spoken words, so dialogue dashes and labels like “Sarah:” survive as ordinary text. It does not detect, move, or reformat speakers on its own." },
  { q: "Can I convert several SRT files at once?", a: "This tool converts one file at a time. Convert each file, then copy the results into one document in order. If you need many videos transcribed in a single run, the Pro batch workspace handles up to 10 URLs." },
  { q: "Do I need to install software or upload my file?", a: "No. Your browser reads the subtitle file and converts it on your device." },
  { q: "Can I start with a video instead of subtitles?", a: "This tool reads existing captions. If you only have a video, transcribe its audio first." },
  { q: "What encoding does the TXT download use?", a: "The download is UTF-8 plain text. You can open it in a text editor or a word processor." },
];

// Growth plan 2026-12-19 (strat-2026-12-19-129c7e49): dedicated VTT-to-text
// content for /tools/vtt-to-txt, mirroring the SRT page structure.
const SINTEL_VTT_SAMPLE = `WEBVTT

1
00:00:01.000 --> 00:00:03.500
This blade has
a dark past.

2
00:00:04.000 --> 00:00:07.000
It has shed much innocent blood.`;

function VttTextExample() {
  const txt = cuesToPlainText(parseSubtitles(SINTEL_VTT_SAMPLE));
  const blockClass = "overflow-x-auto whitespace-pre rounded-lg border border-linesub bg-canvas p-3 text-sm";
  return (
    <section aria-labelledby="vtt-text-example">
      <h2 id="vtt-text-example">WebVTT to txt: before and after</h2>
      <p>
        The same two Sintel captions from the Blender Foundation’s Durian film (<a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>), this time saved as WebVTT. Paste the block below — or your own .vtt file — and the converter returns the spoken words only; the webvtt to txt conversion is the same for a two-cue sample as for a full-length file.
      </p>
      <h3>VTT input</h3>
      <pre className={blockClass}>{SINTEL_VTT_SAMPLE}</pre>
      <p><a href={`data:text/plain;charset=utf-8,${encodeURIComponent(SINTEL_VTT_SAMPLE)}`} download="sintel-example.vtt">Download the example .vtt</a> or paste the block above.</p>
      <h3>TXT output</h3>
      <pre className={blockClass}>{txt}</pre>
      <p>The WEBVTT header, the cue numbers, and the dotted timecodes disappear; “This blade has a dark past.” survives as one line. Line breaks inside a cue become a space, and a single newline separates the two captions.</p>
    </section>
  );
}

function VttTextGuide() {
  return (
    <>
      <section aria-labelledby="vtt-text-beyond-srt">
        <h2 id="vtt-text-beyond-srt">What VTT has beyond SRT — and what a vtt file to text conversion deletes</h2>
        <p>
          A .vtt file carries everything an .srt file carries, plus a few extras WebVTT added. To convert vtt to text, the converter deletes all of that scaffolding and keeps only the spoken words, in order:
        </p>
        <ul>
          <li>The <strong>WEBVTT header line</strong> — required in the file, meaningless in prose.</li>
          <li>Cue identifiers and timecodes such as 00:00:01.000 --&gt; 00:00:03.500 — WebVTT uses a dot before the milliseconds where SRT uses a comma.</li>
          <li>Cue settings like align:start line:0 — positioning hints for the player.</li>
          <li>Inline markup such as &lt;v Speaker&gt; voice tags and &lt;i&gt; italics — the text inside the tags is kept, the tags themselves are dropped.</li>
          <li>NOTE comment blocks and STYLE/REGION definitions — authoring metadata, never spoken.</li>
        </ul>
        <p>Wording, order, and punctuation survive exactly as written; nothing spoken is lost.</p>
      </section>
      <section aria-labelledby="vtt-text-from-audio">
        <h2 id="vtt-text-from-audio">The reverse direction: from audio to a VTT script</h2>
        <p>
          If your starting point is a recording rather than an existing subtitle file, generate the script first. Upload the audio or video to the <Link href="/tools/mp3-to-text">mp3 to text</Link> tool, transcribe it, and export the transcript as VTT — you get fresh timestamps for every cue without touching this page. From there, come back and strip the timing to plain text, or keep the VTT for captions.
        </p>
      </section>
      <section aria-labelledby="vtt-text-vtt-or-srt">
        <h2 id="vtt-text-vtt-or-srt">VTT or SRT: which script should you export?</h2>
        <p>
          Both formats carry the same timing, and both round-trip through the <Link href="/tools/subtitle-converter">subtitle converter</Link>. Choose VTT when the file feeds a web player — HTML5 video, YouTube uploads, and most web caption workflows accept WebVTT natively — or when you rely on WebVTT-only features such as cue positioning or speaker voice tags. Choose SRT when the destination is older software: many desktop editors, some social platforms, and legacy hardware still expect SRT’s comma timecodes. For plain reading text the choice is irrelevant, because this tool removes the timing either way.
        </p>
      </section>
    </>
  );
}

const VTT_TEXT_FAQS: ToolFaq[] = [
  { q: "Does the file have to start with the WEBVTT header line?", a: "A valid WebVTT file starts with the line “WEBVTT”. The converter accepts files with or without it, and in both cases the header never appears in the TXT output — it is scaffolding, not spoken text." },
  { q: "What happens to overlapping cues?", a: "Overlap is allowed in WebVTT, and the converter keeps every cue: overlapping passages appear in file order, one after another, with nothing deduplicated or merged. If two cues repeat the same words, you will see the words twice." },
  { q: "Are NOTE comments and STYLE blocks removed?", a: "Yes. NOTE comment blocks, STYLE, and REGION definitions are authoring metadata, so they are dropped along with the timecodes. Only the text inside cues survives." },
  { q: "Does the TXT keep the original line breaks?", a: "Not exactly. Line breaks inside a cue are joined with a space so each passage reads as one line, and the blank lines between cues are removed — a single line break remains between captions." },
  { q: "Do I need to install software or upload my file?", a: "No. Your browser parses the VTT file and converts it on your device; nothing is uploaded." },
  { q: "Can I start from a video instead of a VTT file?", a: "Yes. Upload the audio or video to the mp3 to text tool, transcribe it, and export VTT — then strip the timing here, or keep it for captions." },
];

export function ToolLanding({ slug, h1, h1Accent, subhead, steps: defaultSteps, sections, faqs: defaultFaqs, tool }: Props) {
  const href = `/tools/${slug}`;
  const isSrtText = slug === "srt-to-txt";
  const isVttText = slug === "vtt-to-txt";
  const steps = isSrtText
    ? [
        { n: "1", t: "Choose or paste", d: "Open an .srt file, or paste its contents and select Convert to Text." },
        { n: "2", t: "Review the words", d: "Edit the plain text in the result box if needed." },
        { n: "3", t: "Copy or download", d: "Copy the result or save it as a .txt file." },
      ]
    : isVttText
    ? [
        { n: "1", t: "Choose or paste", d: "Open a .vtt file, or paste its contents and select Convert to Text." },
        { n: "2", t: "Review the words", d: "Edit the plain text in the result box if needed." },
        { n: "3", t: "Copy or download", d: "Copy the result or save it as a .txt file." },
      ]
    : defaultSteps;
  const faqs = isSrtText ? SRT_TEXT_FAQS : isVttText ? VTT_TEXT_FAQS : defaultFaqs;
  const visibleSections = isSrtText || isVttText ? sections.filter((s) => s.heading === "Common uses") : sections;
  const preferredRelated = getTool(slug)?.relatedSlugs ?? [];
  const orderedRelated = [
    ...preferredRelated.map((relatedSlug) => `/tools/${relatedSlug}`),
    ...TOOL_CARDS.map((card) => card.href),
  ];
  const relatedTools = Array.from(new Set(orderedRelated))
    .map((relatedHref) => TOOL_CARDS.find((card) => card.href === relatedHref))
    .filter(
      (card): card is (typeof TOOL_CARDS)[number] =>
        Boolean(card && card.href !== href && LAUNCH_TOOL_HREFS.has(card.href)),
    )
    .slice(0, 7);

  // One node per visible block: the tool, the breadcrumb, the How It Works steps,
  // and the FAQ section (see toolJsonLd for the HowTo caveat).
  const jsonLd = toolJsonLd({ slug, h1, h1Accent, steps, faqs });

  return (
    <>
      <Header />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <main id="top">
        {/* Hero */}
        <section className="relative overflow-hidden px-6 pb-[72px] pt-[88px]">
          <div className="glow-hero" />
          <div className="relative z-10 mx-auto max-w-[1100px] text-center">
            <div className="mb-5 flex justify-center">
              <SectionLabel>Free Tool</SectionLabel>
            </div>
            <h1 className="h-display mx-auto mb-4 max-w-[900px] text-[2rem] font-extrabold text-ink sm:text-[2.6rem] lg:text-[3.2rem]">
              {h1} <span className="text-irislight">{h1Accent}</span>
            </h1>
            {isSrtText ? (
              <p className="mx-auto mb-8 max-w-[620px] text-[17px] leading-[1.7] text-muted">
                Paste an SRT file below to extract text from srt in your browser — then continue with the <Link href="/tools/subtitle-converter" className="text-irislight underline hover:text-iris">subtitle converter</Link> or the <Link href="/tiktok-transcript-generator" className="text-irislight underline hover:text-iris">TikTok transcript generator</Link>.
              </p>
            ) : isVttText ? (
              <p className="mx-auto mb-8 max-w-[620px] text-[17px] leading-[1.7] text-muted">
                Paste a .vtt file below to turn it into plain text in your browser — then continue with the <Link href="/tools/subtitle-converter" className="text-irislight underline hover:text-iris">subtitle converter</Link>, or transcribe audio straight to a VTT script with the <Link href="/tools/mp3-to-text" className="text-irislight underline hover:text-iris">mp3 to text</Link> tool.
              </p>
            ) : (
              <p className="mx-auto mb-8 max-w-[620px] text-[17px] leading-[1.7] text-muted">
                {subhead}
              </p>
            )}
            <div id={isSrtText ? "srt-input" : isVttText ? "vtt-input" : undefined} tabIndex={isSrtText || isVttText ? -1 : undefined} className="mx-auto max-w-[960px]">{tool}</div>
            <p className="mt-4 text-[13px] text-muted">Free · No signup · Private</p>
          </div>
        </section>

        {/* Breadcrumb */}
        <div className="mx-auto max-w-[1100px] px-6 pb-5">
          <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
            <Link href="/" className="text-irislight">
              ReelTranscript
            </Link>
            <span className="mx-1.5">›</span>
            <Link href="/tools" className="text-irislight">
              Tools
            </Link>
            <span className="mx-1.5">›</span>
            <span>{h1} {h1Accent}</span>
          </nav>
        </div>

        <hr className="mx-6 border-none border-t border-linesub" />

        {/* Content + sidebar */}
        <section className="px-6 py-[72px]">
          <div className="mx-auto grid max-w-[1100px] grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16">
            <div className="legal-prose">
              {isSrtText && <SrtTextExample />}
              {isSrtText && <SrtTextGuide />}
              {isVttText && <VttTextExample />}
              {isVttText && <VttTextGuide />}
              {visibleSections.map((s) => (
                <div key={s.heading}>
                  <h2>{s.heading}</h2>
                  {s.body && <p>{s.body}</p>}
                  {s.items && (
                    <ul>
                      {s.items.map((item) => (
                        <li key={item}>
                          {slug === "subtitle-converter" && item === "Plain UTF-8 TXT without timing" ? (
                            <>Plain UTF-8 TXT: <Link href="/tools/srt-to-txt">remove srt timecodes and keep just the text</Link></>
                          ) : item}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}

              {faqs.length > 0 && (
                <>
                  <h2>FAQ</h2>
                  {faqs.map((f) => (
                    <div key={f.q}>
                      <h3>{f.q}</h3>
                      <p>{f.a}</p>
                    </div>
                  ))}
                </>
              )}
              {isSrtText && <p><a href="#srt-input">Back to the SRT to TXT converter</a></p>}
              {isVttText && <p><a href="#vtt-input">Back to the VTT to TXT converter</a></p>}
            </div>

            <aside>
              <div className="mb-5 text-xs font-bold uppercase tracking-[0.07em] text-iris">
                How It Works
              </div>
              <div className="flex flex-col gap-4">
                {steps.map((s) => (
                  <div key={s.n} className="flex items-start gap-3">
                    <div className="inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border border-iris/25 bg-iris/[0.12] text-xs font-bold text-irislight">
                      {s.n}
                    </div>
                    <div>
                      <div className="mb-1 text-sm font-semibold text-ink">{s.t}</div>
                      <div className="text-[13px] leading-[1.6] text-muted">{s.d}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-7 rounded-xl border border-iris/30 bg-overlay p-5">
                <div className="mb-1 text-[13px] font-semibold text-ink">
                  Transcribe more with Pro
                </div>
                <div className="mb-3.5 text-xs text-muted">$8/month · cancel anytime</div>
                <ul className="mb-4 flex flex-col gap-1.5">
                  {VALUE_ANCHORS.map((v) => (
                    <li key={v} className="flex items-start gap-2 text-[13px] text-body">
                      <span className="mt-0.5 text-irislight">✓</span>
                      {v}
                    </li>
                  ))}
                </ul>
                <TrackedLink
                  href="/#pricing"
                  eventName="upgrade_cta_click"
                  eventProps={{ location: `${slug}_landing` }}
                  className="inline-flex min-h-10 w-full items-center justify-center rounded-lg border border-irislight/35 bg-iris px-4 text-[13px] font-semibold text-white transition-colors hover:bg-irisdeep"
                >
                  Get Pro — $8/mo
                </TrackedLink>
              </div>
            </aside>
          </div>
        </section>

        {/* Related tools + transcription pages */}
        <section className="px-6 pb-[72px]">
          <div className="mx-auto max-w-[1100px]">
            <SectionLabel>Also Try</SectionLabel>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[...relatedTools, ...SEO_CARDS.slice(0, 2)].map((c) => (
                <Link
                  key={c.href}
                  href={c.href}
                  className="block rounded-xl border border-line bg-surface p-[18px] transition-colors hover:border-iris"
                >
                  <div className="mb-1 text-sm font-semibold text-body">{c.title}</div>
                  <div className="text-[13px] text-muted">{c.desc}</div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
