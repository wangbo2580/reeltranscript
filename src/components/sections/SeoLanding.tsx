import Link from "next/link";
import { TrackedLink } from "@/components/TrackedLink";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { TranscribeTool } from "@/components/TranscribeTool";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { SEO_CARDS } from "@/lib/seo-pages";
import { SEARCH_INTENTS } from "@/lib/search-intents";
import { PRICE } from "@/lib/site";
import type { TranslationLanguage } from "@/lib/translation";
import type { TranscriptViewMode } from "@/components/results/TranscriptBody";

type Props = {
  h1: string;
  h1Accent: string;
  subhead: string;
  placeholder: string;
  platform: string; // platform name used in the How-It-Works sidebar wording
  currentSlug: string;
  toolMode?: "transcript" | "script" | "subtitle" | "translator";
  defaultTargetLanguage?: TranslationLanguage;
  defaultViewMode?: TranscriptViewMode;
  relatedHrefs?: string[];
  children: React.ReactNode; // prose intro block
};

export function SeoLanding({
  h1,
  h1Accent,
  subhead,
  placeholder,
  platform,
  currentSlug,
  toolMode = "transcript",
  defaultTargetLanguage,
  defaultViewMode,
  relatedHrefs,
  children,
}: Props) {
  const isScriptExtractor = currentSlug === SEARCH_INTENTS.scriptExtractor.owner;
  const relatedPool = relatedHrefs
    ? relatedHrefs
        .map((href) => SEO_CARDS.find((card) => card.href === href))
        .filter((card): card is (typeof SEO_CARDS)[number] => Boolean(card))
    : SEO_CARDS;
  const related = relatedPool.filter((c) => c.href !== currentSlug);

  return (
    <>
      <Header />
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
            <div className={isScriptExtractor ? "mx-auto max-w-[960px] [&_form]:scroll-mt-24" : "mx-auto max-w-[960px]"}>
              <TranscribeTool
                placeholder={placeholder}
                compact
                mode={toolMode}
                trackLocation={currentSlug.replaceAll("/", "") || "home"}
                defaultTargetLanguage={defaultTargetLanguage}
                defaultViewMode={defaultViewMode}
              />
            </div>
            <p className="mt-4 text-[13px] text-muted">
              {toolMode === "translator" ? "1 free translation per day" : "3 free transcripts per day"}
              {" · No signup · No credit card"}
            </p>
          </div>
        </section>

        {/* Breadcrumb */}
        <div className="mx-auto max-w-[1100px] px-6 pb-5">
          <div className="text-[13px] text-muted">
            <Link href="/" className="text-irislight">
              ReelTranscript
            </Link>
            <span className="mx-1.5">›</span>
            <span>{h1}</span>
          </div>
        </div>

        <hr className="mx-6 border-none border-t border-linesub" />

        {/* Content + sidebar */}
        <section className="px-6 py-[72px]">
          <div
            className={isScriptExtractor
              ? "mx-auto max-w-[760px]"
              : "mx-auto grid max-w-[1100px] grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16"}
          >
            <div className="legal-prose">{children}</div>

            {!isScriptExtractor && <aside>
              <div className="mb-5 text-xs font-bold uppercase tracking-[0.07em] text-iris">
                How It Works
              </div>
              <div className="flex flex-col gap-4">
                {[
                  {
                    n: "1",
                    t: "Paste the URL",
                    d: `Copy the ${platform} video link and paste it above`,
                  },
                  {
                    n: "2",
                    t: "AI Transcribes",
                    d: "Auto-detects language and creates timed text from the public video audio",
                  },
                  {
                    n: "3",
                    t: "Copy or Download",
                    d:
                      toolMode === "subtitle"
                        ? "Review the timed captions, then download SRT, VTT, or TXT"
                        : toolMode === "translator"
                          ? "Review aligned source and translated text, then export bilingual subtitles"
                        : "Copy or download TXT; a minute pack or Pro also unlocks timed SRT/VTT when timing is available",
                  },
                ].map((s) => (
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

              <div className="mt-7 rounded-xl border border-iris/30 bg-overlay p-5 text-center">
                <div className="mb-1 text-[13px] font-semibold text-ink">
                  {toolMode === "translator"
                    ? "Need more than 1 translation/day?"
                    : "Need more than 3 transcripts/day?"}
                </div>
                <div className="mb-3.5 text-xs text-muted">
                  One-time 200-minute pack {PRICE.creditPack} for occasional work · Pro {PRICE.proMonthlyPerMo} for recurring work
                </div>
                <TrackedLink
                  href="/#pricing"
                  eventName="upgrade_cta_click"
                  eventProps={{ location: `${currentSlug.replaceAll("/", "") || "home"}_landing` }}
                  className="inline-flex min-h-10 w-full items-center justify-center rounded-lg border border-irislight/35 bg-iris px-4 text-[13px] font-semibold text-white transition-colors hover:bg-irisdeep"
                >
                  Compare the minute pack and Pro
                </TrackedLink>
              </div>
            </aside>}
          </div>
        </section>

        {/* The script extractor finishes with its own return-to-tool link. */}
        {!isScriptExtractor && <section className="px-6 pb-[72px]">
          <div className="mx-auto max-w-[1100px]">
            <SectionLabel>Also Try</SectionLabel>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((c) => (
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
        </section>}
      </main>
      <Footer />
    </>
  );
}
