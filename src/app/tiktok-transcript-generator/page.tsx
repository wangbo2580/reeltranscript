import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { TranscribeTool } from "@/components/TranscribeTool";
import { safeJsonLd } from "@/lib/json-ld";
import { SITE } from "@/lib/site";
import { CANONICAL_HOST } from "@/lib/canonical-host";

// Standalone tool page for the "tiktok transcript generator" query. The reused
// TranscribeTool is the first screen; body copy is written fresh so it does not
// repeat the homepage product page, /tiktok-transcript-generator-alternatives,
// or the blog tutorials.
const PATH = "/tiktok-transcript-generator";
const TITLE = "Free Online TikTok Transcript Generator";
const DESCRIPTION =
  "Turn a public TikTok link into editable transcript text with a free, online generator — three transcripts a day without an account, TXT copy and download included.";

// Self-referencing canonical pinned to the production host.
const CANONICAL_URL = `https://${CANONICAL_HOST}${PATH}`;

// Page-local FAQ. Question stems deliberately differ from the homepage FAQ
// extras and the alternatives guide; every answer mirrors copy visible here.
const FAQ = [
  {
    q: "Is this generator free, and does it run online?",
    a: "Yes on both counts. It runs in the browser against the public audio of the video you link: nothing to install, and no account for the free tier of three transcripts per day, up to five minutes each, with TXT copy and download included.",
  },
  {
    q: "Which TikTok links work with it?",
    a: "Public videos in the standard tiktok.com/@creator/video/ format. Private accounts, deleted posts, and region-locked videos cannot be fetched, and the tool reports the failure rather than returning invented text.",
  },
  {
    q: "Can I get subtitles from the same transcript?",
    a: "When transcription returns timed segments, the result can switch to a timestamped view, and clean SRT or VTT subtitle files unlock with a minute pack or Pro. Plain TXT copy and download stay free.",
  },
  {
    q: "When is the script extractor a better fit?",
    a: "When the job is an audit rather than plain text. The extractor reviews the same transcript for its Hook, Problem, Solution, Proof, and CTA and ties every field to an evidence line, which suits ad review and hook study.",
  },
  {
    q: "How do I verify a quote against the video?",
    a: "Open the timestamped transcript workflow, which pairs every spoken segment with its source time so you can check the wording and jump back to the exact moment before you publish or cite.",
  },
];

// JSON-LD mirrors only the copy visible on this page.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "ReelTranscript TikTok Transcript Generator",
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

export default function TikTokTranscriptGeneratorPage() {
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
              Free Online TikTok Transcript <span className="text-irislight">Generator</span>
            </h1>
            <p className="mx-auto mb-8 max-w-[620px] text-[17px] leading-[1.7] text-muted">
              Paste a public TikTok link and generate editable transcript text in your browser —
              no sign-up, no install, TXT copy and download included.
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
            alternatives comparison, or the blog tutorials. */}
        <section className="px-6 py-[72px]">
          <article className="legal-prose mx-auto max-w-[760px]">
            <h2>Generate a TikTok transcript in three steps</h2>
            <ol>
              <li>Copy the public URL of the TikTok video and paste it into the field above.</li>
              <li>
                Select <strong>Transcribe Now — Free</strong>. The generator fetches the public
                audio, auto-detects the language across 30+ supported languages, and returns the
                spoken words as editable text.
              </li>
              <li>
                Copy the transcript, download it as TXT, or switch to the timestamped view when
                the source provides segment timing.
              </li>
            </ol>

            <h2>What the generator returns</h2>
            <ul>
              <li>
                <strong>Editable text:</strong> clean transcript copy with TXT export, free on
                every result.
              </li>
              <li>
                <strong>Segment timing when available:</strong> switch views on the result; SRT
                and VTT subtitle exports unlock with a minute pack or Pro.
              </li>
              <li>
                <strong>Detected language:</strong> the result labels the language it recognized
                across 30+ supported languages.
              </li>
              <li>
                <strong>Private by default:</strong> the transcript stays on your device unless
                you choose to save it to your Library.
              </li>
            </ul>

            <h2>Where to take the transcript next</h2>
            <p>This page produces the transcript itself. The companion workflows build on the same text:</p>
            <ul>
              <li>
                <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">TikTok Transcript with Timestamps</Link>{" "}
                keeps every spoken segment beside its source time, so quotes and claims stay
                anchored to the moment they were said.
              </li>
              <li>
                <Link href="/tiktok-script-extractor" className="text-irislight">TikTok Script Extractor</Link>{" "}
                reviews the Hook, Problem, Solution, Proof, and CTA of the same video against
                transcript evidence.
              </li>
              <li>
                <Link href="/tiktok-transcript-generator-alternatives" className="text-irislight">TikTok Transcript Tool Comparison</Link>{" "}
                compares free limits, pricing models, and exports if you are evaluating workflows.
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
