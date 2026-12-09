import type { Metadata } from "next";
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
  "Paste a public TikTok video link and turn the spoken words into editable transcript text. Free and online, with TXT copy and download — no account needed.";

// Self-referencing canonical pinned to the production host.
const CANONICAL_URL = `https://${CANONICAL_HOST}${PATH}`;

// Page-local FAQ. Every answer mirrors copy visible on this page.
const FAQ = [
  {
    q: "Is this TikTok video transcript generator free?",
    a: "Yes. The free tier covers three transcriptions a day, up to five minutes per video, with no account required. Copying and downloading the transcript as TXT stays free on every result; SRT and VTT subtitle exports unlock with a minute pack or Pro.",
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
    a: "Clear, single-speaker audio transcribes well. Music beds, overlapping speakers, heavy accents, and slang reduce accuracy, so verify names, numbers, and quotes against the video before publishing or citing the text.",
  },
  {
    q: "Does it work with non-English TikTok videos?",
    a: "Yes. The transcriber auto-detects the spoken language across 30+ supported languages and labels the result, and the timed segments can be rendered as English through the translation workflow.",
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
              Paste a public TikTok video link and turn the spoken words into editable transcript
              text in your browser — no sign-up, no install, TXT copy and download included.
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

        {/* Body copy — written fresh so no paragraph repeats the homepage, the
            transcript generator page, or the blog tutorials. */}
        <section className="px-6 py-[72px]">
          <article className="legal-prose mx-auto max-w-[760px]">
            <h2>Turn a TikTok video into text in three steps</h2>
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
                Copy the transcript to your clipboard, download it as TXT, or switch the result to
                the timestamped view when the source provides segment timing.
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
                <Link href="/tiktok-transcript-generator" className="text-irislight">TikTok Transcript Generator</Link>{" "}
                is the plain-text workflow with free TXT copy and download, when a clean transcript
                is all you need.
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
