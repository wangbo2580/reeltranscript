import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { TranscribeTool } from "@/components/TranscribeTool";
import { ToolBridge } from "@/components/tools/ToolBridge";
import { safeJsonLd } from "@/lib/json-ld";
import { PRICE, SITE } from "@/lib/site";

// SEO landing for the "tiktok script generator" intent (free / online variants).
// Mirrors the sibling tool pages (script extractor, transcript with timestamps)
// but composes the shared tool components directly so the paste-a-link
// generator sits above the fold.
const PATH = "/tiktok-script-generator";

const PAGE_TITLE = "Free TikTok Script Generator — Online, No Signup";
const PAGE_DESCRIPTION =
  "Free online TikTok script generator: paste a public TikTok link and turn the spoken words into a clean, editable script with hook, problem, solution, proof, and CTA mapped out. No signup — copy or download TXT, CSV, or JSON.";

const FAQ = [
  {
    q: "Is the TikTok script generator free?",
    a: "Yes. The free tier covers 3 generations per day for videos up to 5 minutes, with no account and no credit card. Paid plans only add higher limits, longer videos, subtitle exports, and saved Library storage.",
  },
  {
    q: "Does the generator work online?",
    a: "Yes. It runs in your browser against a public TikTok URL — there is nothing to install. Paste the link and the spoken words come back as editable text you can copy or download.",
  },
  {
    q: "How is a script generator different from a transcript generator?",
    a: "A transcript is the exact spoken wording of the video. This page also maps that wording into a structure draft — hook, problem, solution, proof, and call to action — so you can adapt the format for your own script instead of starting from a blank page.",
  },
  {
    q: "Which TikTok links can be used?",
    a: "Public TikTok videos in the tiktok.com/@creator/video/... format. Private, deleted, restricted, or region-locked videos cannot be accessed, and heavy background music can reduce transcription accuracy.",
  },
  {
    q: "Can I use a generated script for my own videos?",
    a: "Treat the draft as a structural template: review it against the source, then rewrite the idea in your own voice. Copying a creator script word for word does not respect their rights, and AI transcripts can contain errors that must be corrected first.",
  },
];

const STEPS = [
  {
    n: "1",
    t: "Paste a public TikTok link",
    d: "Copy the video URL from the TikTok app or web and drop it into the field above.",
  },
  {
    n: "2",
    t: "Generate the script",
    d: "The spoken audio is transcribed into clean text, and the structure draft maps hook, problem, solution, proof, and CTA.",
  },
  {
    n: "3",
    t: "Copy, export, and adapt",
    d: "Download TXT, CSV, or JSON, then rewrite the structure in your own voice for your next video.",
  },
];

const VALUE_ANCHORS = [
  "Files up to 60 minutes",
  "SRT and VTT subtitle exports with timestamps",
  "30+ languages",
  "Batch workspace for up to 10 URLs",
  "Unlimited saved transcript Library",
  "Editable structure fields with timestamp evidence",
];

const RELATED = [
  {
    href: "/",
    title: "TikTok Transcript Generator",
    desc: "Turn a public TikTok into clean, editable transcript text with timestamps.",
  },
  {
    href: "/tiktok-transcript-with-timestamps",
    title: "TikTok Transcript with Timestamps",
    desc: "Read every spoken segment beside its source time.",
  },
  {
    href: "/tiktok-script-extractor",
    title: "TikTok Script Extractor",
    desc: "Audit hook, problem, solution, proof, and CTA against transcript evidence.",
  },
  {
    href: "/tools",
    title: "Free Video & Subtitle Tools",
    desc: "Convert subtitles, extract audio, and repair SRT and VTT files in your browser.",
  },
];

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PATH,
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
  },
};

export default function TikTokScriptGeneratorPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "ReelTranscript TikTok Script Generator",
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web",
        url: `${SITE.url}${PATH}`,
        description: PAGE_DESCRIPTION,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: [
          "Generate a script draft from a public TikTok URL",
          "Copy clean, editable transcript text",
          "Review Hook, Problem, Solution, Proof, and CTA sections",
          "Free tier: 3 generations per day, no signup",
        ],
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "ReelTranscript", item: SITE.url },
          { "@type": "ListItem", position: 2, name: "Tools", item: `${SITE.url}/tools` },
          { "@type": "ListItem", position: 3, name: "TikTok Script Generator", item: `${SITE.url}${PATH}` },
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
        {/* Hero — the paste-a-link generator above the fold */}
        <section className="relative overflow-hidden px-6 pb-[56px] pt-[88px]">
          <div className="glow-hero" />
          <div className="relative z-10 mx-auto max-w-[1100px] text-center">
            <div className="mb-5 flex justify-center">
              <SectionLabel>Free Tool</SectionLabel>
            </div>
            <h1 className="h-display mx-auto mb-4 max-w-[900px] text-[2rem] font-extrabold text-ink sm:text-[2.6rem] lg:text-[3.2rem]">
              Free TikTok Script <span className="text-irislight">Generator</span>
            </h1>
            <p className="mx-auto mb-8 max-w-[620px] text-[17px] leading-[1.7] text-muted">
              Paste a public TikTok link and generate the spoken script as clean, editable text — free and online, with no signup. The hook, problem, solution, proof, and CTA come back mapped out, so you can adapt the structure for your own video.
            </p>
            <div className="mx-auto max-w-[960px]">
              <TranscribeTool
                compact
                mode="script"
                trackLocation="script_generator_page"
                placeholder="https://www.tiktok.com/@creator/video/..."
              />
              <div className="text-left">
                <ToolBridge
                  line="The free tier covers 3 generations per day. Pro raises the ceiling to 60-minute videos, 10-URL batch audits, and SRT/VTT subtitle exports."
                  ctaLabel={`Get Pro — ${PRICE.proMonthlyPerMo}`}
                  ctaHref="/#pricing"
                  from="tiktok_script_generator_hero"
                />
              </div>
            </div>
            <p className="mt-4 text-[13px] text-muted">Free · No signup · Works online in your browser</p>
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
            <span>TikTok Script Generator</span>
          </nav>
        </div>

        <hr className="mx-6 border-none border-t border-linesub" />

        {/* Content + sidebar */}
        <section className="px-6 py-[72px]">
          <div className="mx-auto grid max-w-[1100px] grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16">
            <div className="legal-prose">
              <h2>How to generate a TikTok script</h2>
              <ol>
                <li>Copy the public TikTok video URL (tiktok.com/@creator/video/…) and paste it into the field above.</li>
                <li>Select the generate button and wait for the spoken words to return as editable text beside the structure draft.</li>
                <li>Copy the script or export TXT, CSV, or JSON, then rewrite the hook, problem, solution, proof, and CTA in your own voice.</li>
              </ol>

              <h2>What one link gives you</h2>
              <ul>
                <li><strong>Script text:</strong> the exact spoken wording, cleaned into readable, editable paragraphs.</li>
                <li><strong>Structure draft:</strong> Hook, Problem, Solution, Proof, and CTA mapped back to transcript lines, with timestamps when the source provides them.</li>
                <li><strong>Downloads:</strong> .txt for notes and AI prompts; .csv and .json include the structure fields for spreadsheets and automations.</li>
                <li><strong>Languages:</strong> transcription handles 30+ languages, and the spoken language is detected automatically.</li>
              </ul>

              <h2>Script generator, transcript generator, or script extractor?</h2>
              <p>All three pages share one transcription engine — pick by the job:</p>
              <ul>
                <li>Only need the exact words? The <Link href="/" className="text-irislight">TikTok transcript generator</Link> on the homepage returns plain transcript text.</li>
                <li>Need every line beside its source time for quoting or editing? Use the <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">TikTok transcript with timestamps</Link>.</li>
                <li>Auditing how a video persuades, with each field checked against transcript evidence? The <Link href="/tiktok-script-extractor" className="text-irislight">TikTok script extractor</Link> is built for that review.</li>
                <li>Looking for subtitle converters, audio extractors, and other utilities? Browse <Link href="/tools" className="text-irislight">all free tools</Link>.</li>
              </ul>

              <h2>Free limits and when to upgrade</h2>
              <p>
                The free tier covers 3 generations per day for videos up to 5 minutes — no account and no credit card. Beyond that, the one-time Minute Pack ({PRICE.creditPack} for 200 minutes) handles 60-minute videos and adds SRT and VTT exports. Pro ({PRICE.proMonthlyPerMo} or {PRICE.proAnnual}/year) adds 10-URL batch audits, unlimited saved transcript Library storage, and 300 transcripts per month.
              </p>
              <p>
                <Link href="/#pricing" className="text-irislight">See the full pricing comparison</Link> — the free allowance resets daily, so occasional use stays free.
              </p>

              <h2>Use generated scripts responsibly</h2>
              <p>
                Transcripts are AI-generated and can mishear names, numbers, and slang, so review every script against the source video before publishing or teaching from it. Adapt the structure in your own voice instead of copying a creator word for word, and respect their rights to the original material.
              </p>

              <h2>Frequently asked questions</h2>
              {FAQ.map((item) => (
                <div key={item.q}>
                  <h3>{item.q}</h3>
                  <p>{item.a}</p>
                </div>
              ))}
            </div>

            <aside>
              <div className="mb-5 text-xs font-bold uppercase tracking-[0.07em] text-iris">
                How It Works
              </div>
              <div className="flex flex-col gap-4">
                {STEPS.map((s) => (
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
                <div className="mb-1 text-[13px] font-semibold text-ink">Transcribe more with Pro</div>
                <div className="mb-3.5 text-xs text-muted">{PRICE.proMonthlyPerMo} · cancel anytime</div>
                <ul className="mb-4 flex flex-col gap-1.5">
                  {VALUE_ANCHORS.map((v) => (
                    <li key={v} className="flex items-start gap-2 text-[13px] text-body">
                      <span className="mt-0.5 text-irislight">✓</span>
                      {v}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/#pricing"
                  className="inline-flex min-h-10 w-full items-center justify-center rounded-lg border border-irislight/35 bg-iris px-4 text-[13px] font-semibold text-white transition-colors hover:bg-irisdeep"
                >
                  Get Pro — {PRICE.proMonthlyPerMo}
                </Link>
              </div>
            </aside>
          </div>
        </section>

        {/* Related pages */}
        <section className="px-6 pb-[72px]">
          <div className="mx-auto max-w-[1100px]">
            <SectionLabel>Also Try</SectionLabel>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {RELATED.map((c) => (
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
