import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { TranscribeTool } from "@/components/TranscribeTool";
import { safeJsonLd } from "@/lib/json-ld";
import { SITE, PUBLIC_FEATURES } from "@/lib/site";
import { CANONICAL_HOST } from "@/lib/canonical-host";

// Standalone tool page for the "tiktok video transcript generator" query,
// including its "free" variant. The reused TranscribeTool is the first screen;
// body copy is written fresh so it does not repeat the homepage, the
// /tiktok-transcript-generator page, or the blog tutorials.
const PATH = "/tiktok-video-transcript-generator";
const TITLE = "Free TikTok Video Transcript Generator";
const DESCRIPTION =
  "Paste a public TikTok video link and turn the spoken words into transcript text and timed subtitles — export translated SRT, bilingual SRT, or WebVTT. Free and online, with TXT copy and download and no account needed.";

// Self-referencing canonical pinned to the production host.
const CANONICAL_URL = `https://${CANONICAL_HOST}${PATH}`;

// Illustrative export samples — fictional lines from an invented cooking video,
// shown only to demonstrate the subtitle file formats this page exports.
const SRT_SAMPLE = `1
00:00:02,400 --> 00:00:05,800
First, salt the water before the pasta goes in.

2
00:00:05,800 --> 00:00:09,200
It should taste like the sea — that is the whole trick.`;

const BILINGUAL_SAMPLE = `1
00:00:02,400 --> 00:00:05,800
Prima, salare l'acqua prima della pasta.
First, salt the water before the pasta goes in.

2
00:00:05,800 --> 00:00:09,200
Deve sapeggiare come il mare — questo è il trucco.
It should taste like the sea — that is the whole trick.`;

// Page-local FAQ. The plain-text `a` mirrors the visible answer and feeds the
// FAQPage JSON-LD; `aJsx` renders the same answer with in-page workflow links.
type Faq = { q: string; a: string; aJsx?: ReactNode };
const FAQ: Faq[] = [
  {
    q: "Is this TikTok video transcript generator free?",
    a: "Yes. The free tier covers three transcriptions a day, up to five minutes per video, with no account required. Copying and downloading the transcript as TXT stays free on every result; subtitle-file exports unlock with a minute pack or Pro, and the TikTok Subtitle Downloader page shows what each caption format looks like.",
    aJsx: (
      <>
        Yes. The free tier covers three transcriptions a day, up to five minutes per video, with
        no account required. Copying and downloading the transcript as TXT stays free on every
        result; subtitle-file exports unlock with a minute pack or Pro, and the{" "}
        <Link href="/tiktok-subtitle-downloader" className="text-irislight">
          TikTok Subtitle Downloader
        </Link>{" "}
        page shows what each caption format looks like.
      </>
    ),
  },
  {
    q: "What does the video transcript include?",
    a: "The spoken words of the video as editable text, a label for the language the transcriber detected, and per-segment timing when the source provides reliable segments. On-screen captions, stickers, and comments are not part of the transcript.",
  },
  {
    q: "Which TikTok videos can be transcribed?",
    a: "Public posts in the standard tiktok.com/@creator/video/ format. Private accounts, deleted posts, and region-locked videos cannot be fetched, and the tool reports the failure instead of returning invented text.",
  },
  {
    q: "How accurate is the generated transcript?",
    a: "Clear, single-speaker audio transcribes well. Music beds, overlapping speakers, heavy accents, and slang reduce accuracy, so verify names, numbers, and quotes against the video before publishing or citing the text — the TikTok Transcript with Timestamps workflow pairs every spoken line with its source time for that check.",
    aJsx: (
      <>
        Clear, single-speaker audio transcribes well. Music beds, overlapping speakers, heavy
        accents, and slang reduce accuracy, so verify names, numbers, and quotes against the video
        before publishing or citing the text — the{" "}
        <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">
          TikTok Transcript with Timestamps
        </Link>{" "}
        workflow pairs every spoken line with its source time for that check.
      </>
    ),
  },
  {
    q: "Does it work with non-English TikTok videos?",
    a: "Yes. The transcriber auto-detects the spoken language across 30+ supported languages and labels the result, and the timed segments can be rendered as English through the Translate TikTok to English workflow, which also exports translated or bilingual SRT. For Russian speech, see the Translate Russian TikTok to English guide.",
    aJsx: (
      <>
        Yes. The transcriber auto-detects the spoken language across 30+ supported languages and
        labels the result, and the timed segments can be rendered as English through the{" "}
        <Link href="/translate-tiktok-video-to-english" className="text-irislight">
          Translate TikTok to English
        </Link>{" "}
        workflow, which also exports translated or bilingual SRT. For Russian speech, see the{" "}
        <Link href="/translate-tiktok-from-russian" className="text-irislight">
          Translate Russian TikTok to English
        </Link>{" "}
        guide.
      </>
    ),
  },
];

// JSON-LD mirrors only the copy visible on this page.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "ReelTranscript TikTok Video Transcript Generator",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web",
      url: `${SITE.url}${PATH}`,
      description: DESCRIPTION,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "ReelTranscript", item: SITE.url },
        { "@type": "ListItem", position: 2, name: TITLE, item: `${SITE.url}${PATH}` },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
  ],
};

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL_URL },
  openGraph: {
    title: `${TITLE} | ReelTranscript`,
    description: DESCRIPTION,
    url: PATH,
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | ReelTranscript`,
    description: DESCRIPTION,
  },
};

export default function TikTokVideoTranscriptGeneratorPage() {
  return (
    <>
      <Header />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <main id="top">
        {/* Hero — the working tool is the first screen. */}
        <section className="relative overflow-hidden px-6 pb-[72px] pt-[88px]">
          <div className="glow-hero" />
          <div className="relative z-10 mx-auto max-w-[1100px] text-center">
            <div className="mb-5 flex justify-center">
              <SectionLabel>Free &amp; Online</SectionLabel>
            </div>
            <h1 className="h-display mx-auto mb-4 max-w-[900px] text-[2rem] font-extrabold text-ink sm:text-[2.6rem] lg:text-[3.2rem]">
              Free TikTok Video Transcript <span className="text-irislight">Generator</span>
            </h1>
            <p className="mx-auto mb-8 max-w-[620px] text-[17px] leading-[1.7] text-muted">
              Paste a public TikTok video link to get transcript text, timed captions, and
              translations — export SRT, bilingual SRT, or WebVTT, with TXT copy and download
              included. No sign-up, no install.
            </p>
            <div className="mx-auto max-w-[960px]">
              {/* compact gives this page the seo_page analytics surface and skips
                  the device-local history list below the form. */}
              <TranscribeTool placeholder="https://www.tiktok.com/@creator/video/..." compact />
            </div>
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
            <span>{TITLE}</span>
          </nav>
        </div>

        <hr className="mx-6 border-none border-t border-linesub" />

        {/* Export selling point — positioned directly after the first screen.
            This page owns the video → subtitle → translation → multi-format
            export workflow, unlike the plain-text sibling page. */}
        <section className="px-6 pb-[64px]" aria-labelledby="export-formats-title">
          <div className="mx-auto max-w-[1100px] rounded-xl border border-line bg-surface p-6 sm:p-8">
            <div className="text-xs font-bold uppercase tracking-[0.08em] text-irislight">
              Video → subtitles → translations
            </div>
            <h2 id="export-formats-title" className="mt-3 text-2xl font-bold tracking-[-0.03em] text-ink">
              Export the spoken words as real subtitle files
            </h2>
            <p className="mt-3 max-w-[760px] text-sm leading-7 text-muted">
              This page is built for the video-to-subtitle workflow, not just plain text. When the
              source provides segment timing, the same result exports through the site&apos;s{" "}
              <code className="rounded bg-iris/[0.1] px-1.5 py-0.5 font-mono text-[12px] text-irislight">/api/export/srt</code>{" "}
              and{" "}
              <code className="rounded bg-iris/[0.1] px-1.5 py-0.5 font-mono text-[12px] text-irislight">/api/export/vtt</code>{" "}
              endpoints in three caption forms:
            </p>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-linesub bg-canvas p-4">
                <div className="text-sm font-bold text-ink">Translated SRT (.srt)</div>
                <div className="mt-1.5 text-[13px] leading-[1.6] text-muted">
                  Caption-ready subtitles carrying the translated line only — for editors, players,
                  and re-dubbing workflows.
                </div>
              </div>
              <div className="rounded-lg border border-linesub bg-canvas p-4">
                <div className="text-sm font-bold text-ink">Bilingual SRT (.srt)</div>
                <div className="mt-1.5 text-[13px] leading-[1.6] text-muted">
                  Each cue keeps the original line above its translation — for review,
                  localization QA, and language learning.
                </div>
              </div>
              <div className="rounded-lg border border-linesub bg-canvas p-4">
                <div className="text-sm font-bold text-ink">WebVTT (.vtt)</div>
                <div className="mt-1.5 text-[13px] leading-[1.6] text-muted">
                  Web-player captions for embedded videos, courses, and internal tools.
                </div>
              </div>
            </div>
            <p className="mt-4 text-[13px] text-muted">
              TXT copy and download stay free on every result; timed subtitle-file exports unlock
              with a minute pack or Pro. Need captions without transcribing first? Open the{" "}
              <Link href="/tiktok-subtitle-downloader" className="text-irislight">
                TikTok Subtitle Downloader
              </Link>
              .
            </p>
          </div>
        </section>

        {/* Example output — format illustration only. Uses fictional lines and
            states that explicitly; no ratings, user counts, or quality claims. */}
        <section className="px-6 pb-[64px]" aria-labelledby="sample-output-title">
          <div className="mx-auto max-w-[1100px]">
            <div className="text-xs font-bold uppercase tracking-[0.08em] text-irislight">
              Example output · fictional video, illustrative format
            </div>
            <h2 id="sample-output-title" className="mt-3 text-2xl font-bold tracking-[-0.03em] text-ink">
              What the subtitle exports look like
            </h2>
            <p className="mt-3 max-w-[760px] text-sm leading-7 text-muted">
              The excerpts below demonstrate the file format only, using invented lines from a
              fictional cooking video. They are not a real transcription result and not a promise
              of output quality — actual wording and timing come from the video you paste.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-line bg-canvas p-5">
                <h3 className="text-sm font-bold text-ink">Translated SRT (excerpt)</h3>
                <pre className="mt-3 overflow-x-auto rounded-lg bg-overlay p-4 font-mono text-[12px] leading-6 text-body">
                  {SRT_SAMPLE}
                </pre>
              </div>
              <div className="rounded-xl border border-line bg-canvas p-5">
                <h3 className="text-sm font-bold text-ink">Bilingual SRT (excerpt)</h3>
                <pre className="mt-3 overflow-x-auto rounded-lg bg-overlay p-4 font-mono text-[12px] leading-6 text-body">
                  {BILINGUAL_SAMPLE}
                </pre>
              </div>
            </div>
          </div>
        </section>

        {/* Body copy — written fresh so no paragraph repeats the homepage, the
            transcript generator page, or the blog tutorials. */}
        <section className="px-6 py-[72px]">
          <article className="legal-prose mx-auto max-w-[760px]">
            <h2>Turn a TikTok video into subtitles and text in three steps</h2>
            <ol>
              <li>
                Copy the link of a public TikTok video and paste it into the tool at the top of
                this page.
              </li>
              <li>
                Select <strong>Transcribe Now — Free</strong>. The generator fetches the public
                audio, auto-detects the spoken language across 30+ supported languages, and
                returns the words as editable text.
              </li>
              <li>
                Copy the transcript to your clipboard, download it as TXT, or — when the source
                provides segment timing — export the result as translated SRT, bilingual SRT, or
                WebVTT subtitles, with a timestamped view for reviewing each cue.
              </li>
            </ol>

            <h2>What the video transcript includes</h2>
            <ul>
              <li>
                <strong>Editable text:</strong> the spoken words of the video, ready to copy or
                download as TXT on the free tier.
              </li>
              <li>
                <strong>Detected language:</strong> the result labels the language it recognized,
                from 30+ supported languages.
              </li>
              <li>
                <strong>Segment timing when available:</strong> switch views on the result to read
                each spoken segment beside its source time.
              </li>
              <li>
                <strong>Private by default:</strong> the transcript stays on your device unless
                you choose to save it to your Library.
              </li>
            </ul>
            <p>
              The generator transcribes speech only. On-screen captions, stickers, text overlays,
              and comments are not part of the transcript, and background music is not written out
              as lyrics.
            </p>

            <h2>Where to take the transcript next</h2>
            <p>This page produces the text itself. The companion workflows build on the same result:</p>
            <ul>
              <li>
                <Link href="/tiktok-video-to-text-converter" className="text-irislight">TikTok Video to Text Converter</Link>{" "}
                is the focused video-to-text page: when the goal is plain converted text rather
                than subtitle files or translations, start there.
              </li>
              <li>
                <Link href="/tiktok-transcript-generator" className="text-irislight">TikTok Transcript Generator</Link>{" "}
                is the plain-text sibling of this page: when you only need clean transcript notes
                and not subtitles, translations, or file exports, use that workflow instead.
              </li>
              <li>
                <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">TikTok Transcript with Timestamps</Link>{" "}
                pairs every spoken segment with its source time, so quotes and claims stay
                anchored to the moment they were said.
              </li>
              <li>
                <Link href="/tiktok-subtitle-downloader" className="text-irislight">TikTok Subtitle Downloader</Link>{" "}
                turns timed segments into editable SRT, VTT, or TXT caption files for editors and
                players.
              </li>
              <li>
                Before you quote the result, the{" "}
                <Link href="/guides/real-tiktok-transcript" className="text-irislight">real TikTok transcript guide</Link>{" "}
                shows two quick checks that the text is faithful to the audio and complete.
              </li>
              {PUBLIC_FEATURES.translator ? (
                <li>
                  <Link href="/translate-tiktok-video-to-english" className="text-irislight">Translate TikTok to English</Link>{" "}
                  renders the same video as an English transcript with aligned source text and
                  timestamps.
                </li>
              ) : null}
            </ul>
            <p>
              For workflow ideas beyond a single video — research, ad review, repurposing — browse
              the <Link href="/use-cases" className="text-irislight">TikTok transcript workflows</Link> collection.
            </p>

            <h2>Free vs Pro quotas</h2>
            <p>
              The current plan limits, so you can pick before a long session:
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line">
                    <th scope="col" className="py-2 pr-4 font-semibold text-ink">Quota</th>
                    <th scope="col" className="py-2 pr-4 font-semibold text-ink">Free</th>
                    <th scope="col" className="py-2 font-semibold text-ink">Pro</th>
                  </tr>
                </thead>
                <tbody className="text-muted">
                  <tr className="border-b border-linesub">
                    <td className="py-2 pr-4 text-body">Transcripts</td>
                    <td className="py-2 pr-4">3 per day</td>
                    <td className="py-2">300 per month</td>
                  </tr>
                  <tr className="border-b border-linesub">
                    <td className="py-2 pr-4 text-body">Transcription minutes</td>
                    <td className="py-2 pr-4">Up to 5 minutes per video</td>
                    <td className="py-2">900 per month</td>
                  </tr>
                  <tr className="border-b border-linesub">
                    <td className="py-2 pr-4 text-body">Max length per video</td>
                    <td className="py-2 pr-4">5 minutes</td>
                    <td className="py-2">60 minutes</td>
                  </tr>
                  <tr className="border-b border-linesub">
                    <td className="py-2 pr-4 text-body">TXT copy and download</td>
                    <td className="py-2 pr-4">Included</td>
                    <td className="py-2">Included</td>
                  </tr>
                  <tr className="border-b border-linesub">
                    <td className="py-2 pr-4 text-body">SRT / bilingual SRT / VTT export</td>
                    <td className="py-2 pr-4">Unlocks with a minute pack or Pro</td>
                    <td className="py-2">Included</td>
                  </tr>
                  <tr className="border-b border-linesub">
                    <td className="py-2 pr-4 text-body">Translation</td>
                    <td className="py-2 pr-4">1 per day</td>
                    <td className="py-2">Included</td>
                  </tr>
                  <tr className="border-b border-linesub">
                    <td className="py-2 pr-4 text-body">Batch comparison</td>
                    <td className="py-2 pr-4">Up to 3 videos</td>
                    <td className="py-2">Up to 10 videos</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 text-body">Library saves</td>
                    <td className="py-2 pr-4">20 items</td>
                    <td className="py-2">Unlimited</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              Pro is $8/month or $59/year; a one-time 200-minute pack at $4.99 covers occasional
              longer work. Both upgrade options unlock the timed subtitle exports on this page.
            </p>

            <h2>Privacy and security</h2>
            <p>
              This page works from the public link you paste — your own media files are never
              uploaded to run it. The tool fetches only the public audio of the video and sends it
              to the transcription provider over an encrypted connection; temporary upload copies
              are deleted automatically after processing, with a one-day storage lifecycle rule as
              a backstop. Operational telemetry is aggregate counters only: it never stores a video
              URL, transcript text, account id, or raw IP address.
            </p>
            <p>
              Your transcript result stays on your device unless you explicitly save it to your
              Library while signed in. How source media, rate limits, and Library saves are
              handled is described in the{" "}
              <Link href="/privacy" className="text-irislight">Privacy Policy</Link>.
            </p>

            <h2>Frequently asked questions</h2>
            {FAQ.map((item) => (
              <div key={item.q}>
                <h3>{item.q}</h3>
                {item.aJsx ?? <p>{item.a}</p>}
              </div>
            ))}
          </article>
        </section>
      </main>
      <Footer />
    </>
  );
}
