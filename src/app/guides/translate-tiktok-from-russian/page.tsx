import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { safeJsonLd } from "@/lib/json-ld";
import { PRICE, PUBLIC_FEATURES, SITE } from "@/lib/site";

// Tutorial guide for the "translate tiktok from russian" query. Deliberately
// different from /translate-tiktok-from-russian (the interactive tool page):
// this page teaches the workflow step by step, links readers into the tool,
// and covers practical limits (free tier, video length, public-video rule)
// that the tool page does not spell out.
const PATH = "/guides/translate-tiktok-from-russian";
const TOOL_PATH = "/translate-tiktok-from-russian";

// 54 chars; with the ' | ReelTranscript' suffix the full query phrase
// 'Translate TikTok from Russian to English' still sits inside the first ~41
// characters, so SERP truncation can only drop the '— Free Guide' tail
// (quality review §8.1).
const TITLE = "Translate TikTok from Russian to English — Free Guide";
// 162 chars (quality review §8.2 target ~160): query phrase, 'free', and
// 'online' all survive even if search engines truncate around 160.
const DESCRIPTION =
  "Translate TikTok from Russian to English online for free: paste the link, check the Russian transcript, review the English lines, then copy the text or subtitles.";

// Visible steps — mirrored 1:1 by the HowTo JSON-LD node below.
const STEPS = [
  {
    title: "Copy the public TikTok link",
    body: "Open the Russian TikTok you want to translate, tap Share, then Copy link. The video must stay public: private, deleted, and region-restricted videos cannot be fetched.",
  },
  {
    title: "Paste the link into the translator",
    body: "Open the ReelTranscript translator page, paste the URL into the field, and keep English as the target language. No account is needed — the first daily translation is free.",
  },
  {
    title: "Check the detected Russian transcript",
    body: "ReelTranscript transcribes the spoken audio and detects the source language automatically. Before reading the translation, scan the source lines to confirm the audio was recognized as Russian.",
  },
  {
    title: "Review the English lines against the timestamps",
    body: "Each English segment is aligned to the Russian line it came from. Use the timestamps to replay moments where names, numbers, slang, or mixed Russian-English phrases look uncertain.",
  },
  {
    title: "Copy the transcript or export bilingual subtitles",
    body: "Copy the English text for notes and summaries, or export bilingual SRT/VTT so the Russian source line and the English translation stay in the same timed cue.",
  },
];

// Visible FAQ — mirrored 1:1 by the FAQPage JSON-LD node below. Kept distinct
// from the tool page FAQ, which already covers draft quality and bilingual export.
const FAQ = [
  {
    q: "Is the Russian-to-English translation free?",
    a: "Yes. The translator includes one free translation per day with no account and no credit card. The minute pack and Pro plans only raise the daily limits and the maximum video length.",
  },
  {
    q: "Do I need to install anything?",
    a: "No. The whole workflow runs online in your browser: paste the link, run the translation, then copy or download the result from the page.",
  },
  {
    q: "How long can the TikTok be?",
    a: "The free daily translation covers videos up to 5 minutes, which fits most TikToks. Paid plans support videos up to 60 minutes for longer interviews and compilations.",
  },
  {
    q: "What if the video is private or deleted?",
    a: "Nothing can be translated. The translator fetches the public video first, so private, deleted, restricted, or region-locked videos fail before any translation runs.",
  },
  {
    q: "Can I translate a Russian TikTok into a language other than English?",
    a: "This guide targets English, which is what most Russian-TikTok searches need. For Spanish, French, German, Japanese, or other targets, use the main TikTok translator, which supports 30+ languages.",
  },
];

// Plain-number limits (free-tier facts mirror the pricing table; price strings
// come from PRICE so prose never drifts from the checkout).
const FREE_LIMITS = [
  "One free translation per day — enough for a one-off video or a first test",
  "Free-tier translations cover videos up to 5 minutes, which fits most TikToks",
  "No account, no credit card, nothing to install — it runs in the browser",
  "Only public videos work; private, deleted, and region-locked links fail",
  `The minute pack (${PRICE.creditPack}, 200 minutes) and Pro (${PRICE.proMonthlyPerMo}) lift the cap to 60-minute videos`,
];

const RELATED = [
  {
    href: "/translate-tiktok-video-to-english",
    title: "Translate TikTok to English",
    desc: "Create an English transcript with aligned source text and timestamps",
  },
  {
    href: "/tiktok-translator",
    title: "TikTok Translator",
    desc: "Translate timed speech and export bilingual subtitles",
  },
  {
    href: "/blog/how-to-get-tiktok-transcript",
    title: "How to Get a TikTok Transcript (3 Ways)",
    desc: "A free transcript tool, TikTok's own captions, or manual transcription",
  },
];

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  robots: PUBLIC_FEATURES.translator ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: PATH,
    type: "article",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function TranslateTikTokFromRussianGuidePage() {
  // Every node mirrors copy the visitor can see: the breadcrumb trail, the
  // numbered steps, and the FAQ section (same convention as tool-json-ld.ts;
  // Google no longer renders HowTo rich results, but other crawlers read it).
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": `${SITE.url}${PATH}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "ReelTranscript",
            item: SITE.url,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "How to Translate a TikTok from Russian to English",
            item: `${SITE.url}${PATH}`,
          },
        ],
      },
      {
        "@type": "HowTo",
        "@id": `${SITE.url}${PATH}#howto`,
        name: "How to translate a TikTok from Russian to English",
        step: STEPS.map((step, index) => ({
          "@type": "HowToStep",
          position: index + 1,
          name: step.title,
          text: step.body,
        })),
      },
      {
        "@type": "FAQPage",
        "@id": `${SITE.url}${PATH}#faq`,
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <Header />
      <main id="top">
        {/* Hero — first screen links straight to the translator tool */}
        <section className="relative overflow-hidden px-6 pb-[72px] pt-[88px]">
          <div className="glow-hero" />
          <div className="relative z-10 mx-auto max-w-[1100px] text-center">
            <div className="mb-5 flex justify-center">
              <SectionLabel>Free Online Guide</SectionLabel>
            </div>
            <h1 className="h-display mx-auto mb-4 max-w-[900px] text-[2rem] font-extrabold text-ink sm:text-[2.6rem] lg:text-[3.2rem]">
              How to Translate a TikTok from Russian <span className="text-irislight">to English</span>
            </h1>
            <p className="mx-auto mb-8 max-w-[620px] text-[17px] leading-[1.7] text-muted">
              A free, online, step-by-step workflow: turn the spoken Russian in a public TikTok into a checked English transcript, then keep it as text or bilingual subtitles. Nothing to install.
            </p>
            <div className="flex justify-center">
              <Link
                href={TOOL_PATH}
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-irislight/35 bg-iris px-6 text-sm font-semibold text-white transition-colors hover:bg-irisdeep"
              >
                Open the Russian → English Translator
              </Link>
            </div>
            <p className="mt-4 text-[13px] text-muted">1 free translation per day · No signup · No credit card</p>
          </div>
        </section>

        {/* Breadcrumb — two levels only: there is no /guides index page to link */}
        <div className="mx-auto max-w-[1100px] px-6 pb-5">
          <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
            <Link href="/" className="text-irislight">
              ReelTranscript
            </Link>
            <span className="mx-1.5">›</span>
            <span>How to Translate a TikTok from Russian to English</span>
          </nav>
        </div>

        <hr className="mx-6 border-none border-t border-linesub" />

        {/* Step-by-step tutorial */}
        <section id="steps" className="scroll-mt-20 px-6 py-[72px]">
          <div className="mx-auto max-w-[820px]">
            <SectionLabel>Step by Step</SectionLabel>
            <h2 className="mb-10 mt-3 text-3xl font-bold tracking-[-0.03em] text-ink">
              Translate a Russian TikTok in five steps
            </h2>
            <div className="flex flex-col gap-4">
              {STEPS.map((step, index) => (
                <div
                  key={step.title}
                  className="flex items-start gap-4 rounded-xl border border-line bg-surface p-6"
                >
                  <div className="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-iris/25 bg-iris/[0.12] text-sm font-bold text-irislight">
                    {index + 1}
                  </div>
                  <div>
                    <h3 className="mb-2 text-[15px] font-semibold text-ink">{step.title}</h3>
                    <p className="text-sm leading-[1.7] text-muted">{step.body}</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-8 text-[15px] leading-[1.7] text-muted">
              That is the whole workflow.{" "}
              <Link href={TOOL_PATH} className="text-irislight">
                Open the free online translator
              </Link>
              , paste your first link, and the English transcript appears beside the detected Russian source lines.
            </p>
          </div>
        </section>

        {/* Practical limits the tool page does not spell out */}
        <section className="px-6 pb-[72px]">
          <div className="mx-auto max-w-[820px]">
            <SectionLabel>Before You Start</SectionLabel>
            <h2 className="mb-10 mt-3 text-3xl font-bold tracking-[-0.03em] text-ink">
              Free limits, in plain numbers
            </h2>
            <ul className="flex flex-col gap-3">
              {FREE_LIMITS.map((item) => (
                <li key={item} className="flex items-start gap-3 text-[15px] leading-[1.7] text-muted">
                  <span className="feature-dot" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-8 text-[15px] leading-[1.7] text-muted">
              You can run today&apos;s free translation on the{" "}
              <Link href={TOOL_PATH} className="text-irislight">
                Russian TikTok translator page
              </Link>{" "}
              — the steps above take about a minute per video.
            </p>
          </div>
        </section>

        {/* FAQ (static, server-rendered so the text stays crawlable) */}
        <section id="faq" className="scroll-mt-20 px-6 pb-[72px]">
          <div className="mx-auto max-w-[820px]">
            <SectionLabel>FAQ</SectionLabel>
            <h2 className="mb-10 mt-3 text-3xl font-bold tracking-[-0.03em] text-ink">
              Questions about translating Russian TikToks
            </h2>
            <div>
              {FAQ.map((item) => (
                <div key={item.q} className="border-b border-linesub py-5">
                  <h3 className="text-[15px] font-semibold text-ink">{item.q}</h3>
                  <p className="mt-2 text-sm leading-[1.7] text-muted">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Related */}
        <section className="px-6 pb-[72px]">
          <div className="mx-auto max-w-[1100px]">
            <SectionLabel>Also Try</SectionLabel>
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
