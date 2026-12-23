import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { TranscribeTool } from "@/components/TranscribeTool";
import { safeJsonLd } from "@/lib/json-ld";
import { SITE } from "@/lib/site";
import { CANONICAL_HOST } from "@/lib/canonical-host";

// Standalone tool page for the "tiktok transcript extractor" query. It reuses
// the site-wide TranscribeTool as the first screen, the way
// /tiktok-transcript-generator does, with body copy written fresh so this page
// never repeats that page, the homepage product page, or the blog tutorials.
const PATH = "/tiktok-transcript-extractor";
const TITLE = "Free Online TikTok Transcript Extractor";
const DESCRIPTION =
  "Free online TikTok transcript extractor: paste a public video link and pull the spoken words out as editable text — three extractions a day without an account, TXT copy and download included.";

// Self-referencing canonical pinned to the production host.
const CANONICAL_URL = `https://${CANONICAL_HOST}${PATH}`;

// Page-local FAQ. Answers render as ReactNode so key answers can carry
// internal links to the companion workflow pages; each item keeps an `aText`
// plain-text twin so the JSON-LD FAQPage below mirrors exactly what is
// visible on this page.
const FAQ: { q: string; a: React.ReactNode; aText: string }[] = [
  {
    q: "Is this TikTok transcript extractor free to use?",
    a: (
      <>
        Yes. Three extractions a day are free with no account, up to five
        minutes per video, and TXT copy and download stay free on every result.
        Paid plans only extend the daily cap and unlock SRT/VTT subtitle
        exports. More free converters and repair utilities live in the{" "}
        <Link href="/tools" className="text-irislight">
          subtitle and transcription tools
        </Link>{" "}
        library.
      </>
    ),
    aText:
      "Yes. Three extractions a day are free with no account, up to five minutes per video, and TXT copy and download stay free on every result. Paid plans only extend the daily cap and unlock SRT/VTT subtitle exports. More free converters and repair utilities live in the subtitle and transcription tools library.",
  },
  {
    q: "Does it work online without installing anything?",
    a: (
      <>
        It runs online in your browser against the public audio of the video
        you paste: nothing to install, no browser extension, and no microphone
        or file access. If a link cannot be fetched, the extractor reports the
        failure rather than returning invented text.
      </>
    ),
    aText:
      "It runs online in your browser against the public audio of the video you paste: nothing to install, no browser extension, and no microphone or file access. If a link cannot be fetched, the extractor reports the failure rather than returning invented text.",
  },
  {
    q: "Which TikTok links can it extract from?",
    a: (
      <>
        Public videos in the standard tiktok.com/@creator/video/ format.
        Private accounts, deleted posts, and region-locked videos cannot be
        reached, so those links fail with a clear message instead of producing
        a partial or guessed transcript.
      </>
    ),
    aText:
      "Public videos in the standard tiktok.com/@creator/video/ format. Private accounts, deleted posts, and region-locked videos cannot be reached, so those links fail with a clear message instead of producing a partial or guessed transcript.",
  },
  {
    q: "How is the extractor different from the transcript generator?",
    a: (
      <>
        Both pages run the same transcription engine; they frame the job
        differently. The{" "}
        <Link href="/tiktok-transcript-generator" className="text-irislight">
          TikTok transcript generator
        </Link>{" "}
        is the general workflow for turning links into transcript notes, while
        this page stays focused on pulling the spoken words out of one video.
        When every line must stay attached to its moment, continue to the{" "}
        <Link
          href="/tiktok-transcript-with-timestamps"
          className="text-irislight"
        >
          timestamped transcript workflow
        </Link>
        .
      </>
    ),
    aText:
      "Both pages run the same transcription engine; they frame the job differently. The TikTok transcript generator is the general workflow for turning links into transcript notes, while this page stays focused on pulling the spoken words out of one video. When every line must stay attached to its moment, continue to the timestamped transcript workflow.",
  },
];

// Illustrative plain-text sample for the example-output block. Fictional
// wording, no real creator, no fabricated metrics. This page shows the
// timestamped reading view to complement the plain-text sample on
// /tiktok-transcript-generator; both views come from the same result.
const SAMPLE_EXTRACT = `Transcript — segments with source times
Detected language: English

[00:00] Here is the fastest way to answer one question twice.
[00:05] Record the answer once, then send the clip instead of typing it.
[00:11] Check the wording first, because the clip becomes your reply.
[00:16] One saved answer, reused every time the question returns.`;

// JSON-LD mirrors only the copy visible on this page.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "ReelTranscript TikTok Transcript Extractor",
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
        acceptedAnswer: { "@type": "Answer", text: item.aText },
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

export default function TikTokTranscriptExtractorPage() {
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
              Free Online TikTok Transcript <span className="text-irislight">Extractor</span>
            </h1>
            <p className="mx-auto mb-8 max-w-[620px] text-[17px] leading-[1.7] text-muted">
              Paste a public TikTok link and extract the spoken words as clean, editable text in
              your browser — no sign-up, no install, TXT copy and download included.
            </p>
            <div className="mx-auto max-w-[960px]">
              {/* compact gives this page the seo_page analytics surface and skips
                  the device-local history list below the form. */}
              <TranscribeTool placeholder="https://www.tiktok.com/@creator/video/..." compact />
            </div>
            <p className="mt-4 text-[13px] text-muted">Free · No signup · Private</p>
            <Link href="/tiktok-link-checker" className="mt-3 inline-block text-sm text-irislight underline">TikTok link not working? Check the share URL</Link>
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

        {/* Body copy — written fresh so no paragraph repeats
            /tiktok-transcript-generator, the homepage, or the blog tutorials. */}
        <section className="px-6 py-[72px]">
          <article className="legal-prose mx-auto max-w-[760px]">
            <h2>Extract a TikTok transcript in three steps</h2>
            <ol>
              <li>Copy the public URL of the TikTok video and paste it into the field above.</li>
              <li>
                Select <strong>Transcribe Now — Free</strong>. The extractor fetches the public
                audio, auto-detects the language across 30+ supported languages, and returns the
                spoken words as editable text.
              </li>
              <li>
                Copy the transcript, download it as TXT, or switch to the timestamped view when
                the source provides segment timing.
              </li>
            </ol>

            <h2>What the extractor pulls out of a video</h2>
            <p>
              Extraction means the spoken words leave the video and become text you control. Every
              result on this page includes:
            </p>
            <ul>
              <li>
                <strong>Editable spoken text:</strong> the transcript as plain copy, free to
                quote, study, or repurpose, with TXT copy and download on every result.
              </li>
              <li>
                <strong>Segment timing when available:</strong> the result can switch to a
                timestamped view; SRT and VTT subtitle exports unlock with a minute pack or Pro.
              </li>
              <li>
                <strong>Detected language:</strong> the result labels the language it recognized
                across 30+ supported languages.
              </li>
              <li>
                <strong>Private by default:</strong> only transcripts you choose to save are added to your Library.
              </li>
            </ul>

            <h2>What the extracted text looks like</h2>
            <p>
              The block below is an illustrative sample of the timestamped reading view — it is
              not a real creator&apos;s video and carries no performance claims. When a link
              cannot be fetched, the extractor reports the failure instead of inventing text.
            </p>
            <div className="my-6 rounded-xl border border-line bg-surface p-5">
              <div className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-irislight">
                Example output · illustrative only
              </div>
              <pre className="whitespace-pre-wrap font-mono text-[13px] leading-6 text-body">
                {SAMPLE_EXTRACT}
              </pre>
            </div>

            <h2>Where to take the extracted transcript</h2>
            <p>
              The extractor produces the text itself. The companion pages build on the same
              result:
            </p>
            <ul>
              <li>
                <Link href="/tiktok-transcript-generator" className="text-irislight">TikTok Transcript Generator</Link>{" "}
                is the general generator workflow with the same engine, its own step-by-step
                guide, and a free-versus-Pro limit table.
              </li>
              <li>
                <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">TikTok Transcript with Timestamps</Link>{" "}
                keeps every spoken segment beside its source time, so quotes and claims stay
                anchored to the moment they were said.
              </li>
              <li>
                <Link href="/tools" className="text-irislight">Subtitle &amp; transcription tools</Link>{" "}
                covers the rest of the free toolkit: subtitle conversion between SRT, VTT, and
                TXT, caption repair, and audio-to-text uploads.
              </li>
            </ul>

            <h2>Frequently asked questions</h2>
            {FAQ.map((item) => (
              <div key={item.q}>
                <h3>{item.q}</h3>
                <p>{item.a}</p>
              </div>
            ))}
          </article>
        </section>
      </main>
      <Footer />
    </>
  );
}
