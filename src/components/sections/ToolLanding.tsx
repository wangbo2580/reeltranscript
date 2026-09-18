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
import { SITE } from "@/lib/site";
import { safeJsonLd } from "@/lib/json-ld";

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

export function ToolLanding({ slug, h1, h1Accent, subhead, steps, sections, faqs, tool }: Props) {
  const href = `/tools/${slug}`;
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

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE.url}${href}#software`,
        name: `${h1} ${h1Accent} — ReelTranscript`,
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        url: `${SITE.url}${href}`,
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${SITE.url}${href}#breadcrumb`,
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
            name: "Tools",
            item: `${SITE.url}/tools`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: `${h1} ${h1Accent}`,
            item: `${SITE.url}${href}`,
          },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${SITE.url}${href}#faq`,
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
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
            <p className="mx-auto mb-8 max-w-[620px] text-[17px] leading-[1.7] text-muted">
              {subhead}
            </p>
            <div className="mx-auto max-w-[960px]">{tool}</div>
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
              {sections.map((s) => (
                <div key={s.heading}>
                  <h2>{s.heading}</h2>
                  {s.body && <p>{s.body}</p>}
                  {s.items && (
                    <ul>
                      {s.items.map((item) => (
                        <li key={item}>{item}</li>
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
