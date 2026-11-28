import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { TranscribeTool } from "@/components/TranscribeTool";
import { safeJsonLd } from "@/lib/json-ld";
import { PRICE, SITE } from "@/lib/site";

// Dedicated keyword page for "tiktok transcript generator" (free / online
// variants). The working tool is the first screen. Positioning stays distinct:
// the homepage owns the full product pitch, /tiktok-transcript-generator-alternatives
// owns the vendor comparison, and /blog/transcribe-tiktok-video owns the
// step-by-step workflow and troubleshooting guide. This page keeps the generator
// plus a keyword-focused FAQ and routes readers to the neighboring workflows
// through internal links instead of duplicating them.

const PATH = "/tiktok-transcript-generator";
const TITLE = "TikTok Transcript Generator — Free & Online, No Signup";
const DESCRIPTION =
  "Paste a public TikTok link into this free online TikTok transcript generator — clean, editable text in seconds, timestamps included. No signup or install.";

const FAQ = [
  {
    q: "Is this TikTok transcript generator really free?",
    a: "Yes. The free tier covers three transcripts a day, videos up to five minutes, with no account and no card. Paid plans raise the limits — longer videos, batch comparison, subtitle export, and Library storage — but the generator itself is free to use every day.",
  },
  {
    q: "Does it work online without installing anything?",
    a: "Yes. The generator runs in your browser against the public video URL. There is no app, browser extension, or upload step for TikTok links, and you never hand over a TikTok account or password.",
  },
  {
    q: "Which TikTok links can the generator read?",
    a: "Links that point at a single public video, such as https://www.tiktok.com/@creator/video/123. Profile URLs are not supported, and private, deleted, age-restricted, or region-locked videos cannot be reached by any link-based tool.",
  },
  {
    q: "Does the generated transcript include timestamps?",
    a: "When the transcription step returns reliable segment timing, the text can be read beside its source times and eligible results export as SRT or VTT subtitles. When timing is unreliable, the tool returns plain text rather than invented timecodes.",
  },
  {
    q: "How accurate are the transcripts?",
    a: "Accuracy depends on the audio. Clear talking-head speech transcribes well, while loud music, overlapping speakers, strong accents, and slang cause errors on every automatic tool. Treat the result as a draft and check names, numbers, and quotations against the video.",
  },
];

const RELATED: Array<{ href: string; title: string; desc: string }> = [
  { href: "/tiktok-transcript-with-timestamps", title: "TikTok Transcript with Timestamps", desc: "Read every spoken segment beside its source time." },
  { href: "/tiktok-script-extractor", title: "TikTok Script Extractor", desc: "Extract the spoken script, then review Hook, Problem, Solution, Proof, and CTA." },
  { href: "/tiktok-subtitle-downloader", title: "TikTok Subtitle Downloader", desc: "Create and download editable SRT, VTT, or TXT captions." },
  { href: "/tiktok-transcript-generator-alternatives", title: "TikTok Transcript Tool Comparison", desc: "Compare free limits, pricing, batch workflows, exports, and storage." },
  { href: "/instagram-transcript-generator", title: "Instagram Reel Transcript", desc: "Public Instagram Reel transcription, in beta." },
  { href: "/blog/how-to-get-tiktok-transcript", title: "How to Get a TikTok Transcript", desc: "Three ways compared, with the pros and cons of each." },
  { href: "/blog/transcribe-tiktok-video", title: "How to Transcribe a TikTok Video Fast", desc: "The fast link-based workflow, plus what to do when it fails." },
  { href: "/use-cases", title: "TikTok Transcript Workflows", desc: "Research, ad review, repurposing, and batch analysis." },
];

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: {
    title: "Free TikTok Transcript Generator — Online",
    description: "Turn a public TikTok into clean, editable transcript text — free and online, no signup.",
    url: PATH,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function TikTokTranscriptGeneratorPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE.url}${PATH}#software`,
        name: "ReelTranscript TikTok Transcript Generator",
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web",
        url: `${SITE.url}${PATH}`,
        description: DESCRIPTION,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: [
          "Paste a public TikTok URL and generate a transcript online",
          "Copy the text or download it as .txt",
          "Timestamped segments when reliable timing is returned",
          "30+ languages detected automatically",
          "Three free transcripts per day, no account required",
        ],
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "ReelTranscript", item: SITE.url },
          { "@type": "ListItem", position: 2, name: "TikTok Transcript Generator", item: `${SITE.url}${PATH}` },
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

  return (
    <>
      <Header />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <main id="top">
        {/* Tool hero — the generator is the first screen of this page. */}
        <section className="relative overflow-hidden px-6 pb-14 pt-[88px]">
          <div className="glow-hero" />
          <div className="relative z-10 mx-auto max-w-[900px] text-center">
            <div className="mb-5 flex justify-center">
              <SectionLabel>Free Online Tool</SectionLabel>
            </div>
            <h1 className="h-display text-[2.1rem] font-extrabold text-ink sm:text-[3rem]">
              TikTok Transcript Generator <span className="text-irislight">— Free & Online</span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-7 text-muted">
              Paste a public TikTok link to generate clean, editable transcript text. Free and
              fully online — no signup, no install, three transcripts a day.
            </p>
            <div className="mx-auto mt-8 max-w-[960px] text-left">
              <TranscribeTool trackLocation="tiktok_transcript_generator" />
              <p className="mt-4 text-center text-[13px] text-muted">Free · No signup · Private</p>
            </div>
          </div>
        </section>

        <section className="px-6 pb-16">
          <article className="legal-prose mx-auto max-w-4xl">
            <h2>How to generate a TikTok transcript online</h2>
            <ol>
              <li><strong>Copy the video link.</strong> In the TikTok app or on the web, open a public video, tap Share, then Copy link.</li>
              <li><strong>Paste it into the generator above.</strong> Standard tiktok.com video URLs work, including shared links that carry tracking parameters.</li>
              <li><strong>Press Transcribe and take the text.</strong> Copy the transcript, download it as .txt, or continue to timestamps and subtitles when the job needs them.</li>
            </ol>

            <h2>What the generator produces</h2>
            <ul>
              <li>Editable plain text you can copy or download as a .txt file</li>
              <li>Spoken segments beside their source times when the audio returns reliable timing</li>
              <li>Automatic language detection — the transcript comes back in the language of the video, not translated</li>
              <li>30+ languages supported</li>
              <li>Free tier: three transcripts a day, videos up to five minutes, no account required</li>
            </ul>

            <h2>One job done well, then hand off</h2>
            <p>
              This page keeps to one job: turning a public TikTok into text you can search, quote, and edit. When the next step is more specific, continue in the matching workflow:
            </p>
            <ul>
              <li>Checking a quote against the moment it was said? The <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">TikTok transcript with timestamps</Link> keeps every segment beside its source time.</li>
              <li>Reviewing how the video is structured? The <Link href="/tiktok-script-extractor" className="text-irislight">TikTok Script Extractor</Link> maps the hook, problem, solution, proof, and CTA back to transcript evidence.</li>
              <li>Need a caption file instead of reading text? The <Link href="/tiktok-subtitle-downloader" className="text-irislight">TikTok Subtitle Downloader</Link> exports editable SRT, VTT, or TXT.</li>
              <li>Still comparing tools? The <Link href="/tiktok-transcript-generator-alternatives" className="text-irislight">transcript tool comparison</Link> lays out free limits, pricing models, and workflows side by side.</li>
            </ul>

            <h2>Free online, with limits that are easy to understand</h2>
            <p>
              The generator is free to use online: three public TikTok transcripts a day, up to five minutes each, no account and no card. Source media is processed temporarily and is not retained, and transcripts are stored only when you sign in and explicitly save them to your Library. If a workflow outgrows those limits — longer videos, batch comparison, subtitle export, and a searchable Library — Pro is {PRICE.proMonthly}/month or {PRICE.proAnnual}/year.
            </p>

            <h2>Use generated transcripts responsibly</h2>
            <p>
              Transcripts are AI-generated drafts, not certified transcription. Accuracy drops on loud music, overlapping speakers, accents, and slang. Check names, numbers, and quotations against the video before publishing, and only process videos you have the right to use.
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

        {/* Internal links to the neighboring tools and guides. */}
        <section className="px-6 pb-[72px]">
          <div className="mx-auto max-w-[1100px]">
            <SectionLabel>Related tools and guides</SectionLabel>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {RELATED.map((card) => (
                <Link
                  key={card.href}
                  href={card.href}
                  className="block rounded-xl border border-line bg-surface p-[18px] transition-colors hover:border-iris"
                >
                  <div className="mb-1 text-sm font-semibold text-body">{card.title}</div>
                  <div className="text-[13px] text-muted">{card.desc}</div>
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
