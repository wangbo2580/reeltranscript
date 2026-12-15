import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { TranscribeTool } from "@/components/TranscribeTool";
import { safeJsonLd } from "@/lib/json-ld";
import { SITE } from "@/lib/site";
import { CANONICAL_HOST } from "@/lib/canonical-host";

// Standalone transcript page for the "tiktok transcript" query. Unlike the
// generator siblings, this page is positioned on getting and reading the
// verbatim transcript itself: paste a link above, read the spoken words as
// text, and take the reading further with timestamps. Body copy is written
// fresh so it does not repeat the homepage, /tiktok-transcript-generator,
// /tiktok-video-to-text-converter, or the blog tutorials.
const PATH = "/tiktok-transcript";
const TITLE = "TikTok Transcript — Read the Verbatim Transcript of Any Public Video";
const DESCRIPTION =
  "Get the verbatim TikTok transcript of any public video: paste the link, read every spoken word as editable text, and keep reading with timestamps. Free, no sign-up.";

// Self-referencing canonical pinned to the production host.
const CANONICAL_URL = `https://${CANONICAL_HOST}${PATH}`;

// Illustrative plain-text sample for the reading example: invented lines from
// a fictional bakery video, shown only to demonstrate what a transcript reads
// like. Not a real creator, no performance or accuracy claims.
const SAMPLE_READING = `Transcript — verbatim reading
Detected language: English

Start the night before, and tomorrow is easy.
Weigh the flour — cups lie more than a scale ever will.
If the dough springs back slowly, give it ten more minutes.
Write down what you changed, or you will chase it for weeks.`;

// Page-local FAQ. The plain-text `a` mirrors the visible answer and feeds the
// FAQPage JSON-LD; `aJsx` renders the same answer with in-page workflow links.
type Faq = { q: string; a: string; aJsx?: ReactNode };
const FAQ: Faq[] = [
  {
    q: "What is a TikTok transcript?",
    a: "A TikTok transcript is the verbatim written record of everything spoken in a video, in the order it was said. This page produces that record from any public TikTok link: paste the URL above, and the transcript appears as editable text you can read in place, copy, or download as TXT — free, with no account.",
  },
  {
    q: "How do I get the transcript of a TikTok video?",
    a: "Three steps: copy the public video URL, paste it into the field at the top of this page, and select Transcribe Now — Free. The transcript of the spoken audio returns in your browser as editable text, so you can read it immediately without downloading anything.",
  },
  {
    q: "Can I read the transcript with timestamps?",
    aJsx: (
      <>
        Yes. When the source provides segment timing, the result can switch to a timestamped
        view so you read each spoken segment beside its source time. The{" "}
        <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">
          transcript with timestamps workflow
        </Link>{" "}
        shows how to use that view to verify quotes against the exact moment they were said.
      </>
    ),
    a: "Yes. When the source provides segment timing, the result can switch to a timestamped view so you read each spoken segment beside its source time. The transcript with timestamps workflow shows how to use that view to verify quotes against the exact moment they were said.",
  },
  {
    q: "Does reading the transcript here cost anything?",
    aJsx: (
      <>
        The free tier covers three transcripts per day, videos up to five minutes, no account,
        with TXT copy and download always included. Timed SRT/VTT caption exports unlock with a
        minute pack or Pro; the{" "}
        <Link href="/tiktok-subtitle-downloader" className="text-irislight">
          subtitle downloader
        </Link>{" "}
        covers turning timing data into caption files when you need them.
      </>
    ),
    a: "The free tier covers three transcripts per day, videos up to five minutes, no account, with TXT copy and download always included. Timed SRT/VTT caption exports unlock with a minute pack or Pro; the subtitle downloader covers turning timing data into caption files when you need them.",
  },
  {
    q: "Which TikTok links return a transcript?",
    a: "Public posts in the standard tiktok.com/@creator/video/ format. Private accounts, deleted posts, and region-locked videos cannot be fetched, and the tool reports the failure instead of inventing text.",
  },
  {
    q: "How faithful is the transcript to what was said?",
    a: "Clear single-speaker audio reads best. Music beds, overlapping speakers, and heavy accents introduce errors, so while reading, check names, numbers, and quotes against the video before publishing or citing them.",
  },
];

// JSON-LD mirrors only the copy visible on this page.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      name: TITLE,
      url: CANONICAL_URL,
      description: DESCRIPTION,
      isPartOf: { "@id": `${SITE.url}/#website` },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "ReelTranscript", item: SITE.url },
        { "@type": "ListItem", position: 2, name: TITLE, item: CANONICAL_URL },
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

export default function TikTokTranscriptPage() {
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
              TikTok <span className="text-irislight">Transcript</span> — Read Every Spoken Word
            </h1>
            <p className="mx-auto mb-8 max-w-[620px] text-[17px] leading-[1.7] text-muted">
              Paste a public TikTok link and read the verbatim transcript in your browser —
              every spoken word as editable text. No sign-up, TXT copy and download included.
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
            <span>TikTok Transcript</span>
          </nav>
        </div>

        <hr className="mx-6 border-none border-t border-linesub" />

        {/* Body copy — focused on getting and reading the verbatim transcript.
            Written fresh so no paragraph repeats the homepage or the sibling
            generator, converter, and alternatives pages. */}
        <section className="px-6 py-[72px]">
          <article className="legal-prose mx-auto max-w-[760px]">
            <p>
              A TikTok transcript is the written record of a video&apos;s speech — every spoken
              word, in the order it was said. This page is built for reading that record: paste
              the public link above, and the transcript appears as clean text you can read on
              the page, quote from, or download as TXT. Free, no account required.
            </p>

            <h2>How to get the transcript in three steps</h2>
            <ol>
              <li>Copy the public URL of the TikTok video and paste it into the field above.</li>
              <li>
                Select <strong>Transcribe Now — Free</strong>. The spoken audio is fetched,
                the language is auto-detected across 30+ supported languages, and the verbatim
                text returns in your browser.
              </li>
              <li>
                Read it in place: copy the text, download it as TXT, or switch to the
                timestamped view to read each line beside its source time.
              </li>
            </ol>

            <h2>What a transcript reads like</h2>
            <p>
              The block below is an illustrative sample of the reading format — invented lines
              from a fictional video, not a real creator&apos;s post and not a promise of
              recognition quality. If a link cannot be fetched, the tool reports the failure
              instead of inventing text.
            </p>
            <div className="my-6 rounded-xl border border-line bg-surface p-5">
              <div className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-irislight">
                Example transcript · illustrative only
              </div>
              <pre className="whitespace-pre-wrap font-mono text-[13px] leading-6 text-body">
                {SAMPLE_READING}
              </pre>
            </div>

            <h2>Reading habits that make a transcript useful</h2>
            <ul>
              <li>
                <strong>Read the first lines for the hook:</strong> the opening sentence usually
                carries the video&apos;s promise, so it is the fastest thing to check when you
                are skimming.
              </li>
              <li>
                <strong>Mark quotes while reading:</strong> anything you plan to cite should be
                checked against the video — the timestamped view pairs each line with the
                moment it was spoken.
              </li>
              <li>
                <strong>Expect the weak spots:</strong> names, brand names, numbers, and slang
                are where transcription errors cluster, so slow down when the reading hits them.
              </li>
              <li>
                <strong>Keep the raw text:</strong> the TXT download preserves the verbatim
                record even after you edit or summarize it elsewhere.
              </li>
            </ul>

            <h2>Free limits while reading</h2>
            <p>
              The free tier covers three transcripts per day, videos up to five minutes, with
              no account — and plain-text copy and download stay free on every result. Timed
              SRT/VTT caption exports unlock with a one-time 200-minute pack or Pro. Pro is
              $8/month or $59/year and raises the per-video limit to 60 minutes.
            </p>

            <h2>Privacy while you read</h2>
            <ul>
              <li>
                The tool reads the public audio of the link you paste during your browser
                session; nothing is installed and no microphone or file access is used.
              </li>
              <li>
                Fetched audio is kept only temporarily — ownership checks and a 30-minute
                time-to-live delete it, with a one-day bucket lifecycle rule as a backstop.
              </li>
              <li>
                The transcript stays on your device unless you explicitly save it to your
                Library.
              </li>
            </ul>
            <p>
              The full data-handling details live in the{" "}
              <Link href="/privacy" className="text-irislight">
                Privacy Policy
              </Link>
              .
            </p>

            <h2>Where to take the transcript after reading</h2>
            <p>This page gets you the verbatim text. The companion pages build on the same reading:</p>
            <ul>
              <li>
                The <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">transcript with timestamps</Link>{" "}
                workflow keeps every spoken segment beside its source time, so a quote you read
                here can be anchored to the exact second it was said.
              </li>
              <li>
                The <Link href="/tiktok-video-to-text-converter" className="text-irislight">video to text converter</Link>{" "}
                covers the same job from the conversion angle, including converting a video — or
                just its audio — from a public link into editable text.
              </li>
              <li>
                The <Link href="/tiktok-script-extractor" className="text-irislight">script extractor</Link>{" "}
                reviews the same spoken words for their Hook, Problem, Solution, Proof, and CTA,
                each field tied to a transcript evidence line.
              </li>
              <li>
                The <Link href="/tiktok-subtitle-downloader" className="text-irislight">subtitle downloader</Link>{" "}
                turns the same timing data into editable SRT, VTT, or TXT caption files when the
                reading needs to become captions.
              </li>
              <li>
                The <Link href="/tiktok-transcript-generator" className="text-irislight">transcript generator</Link>{" "}
                page documents the generation workflow itself — three steps, output details, and
                a free-vs-Pro table — if you want the tooling view rather than the reading view.
              </li>
            </ul>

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
