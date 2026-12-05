import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/sections/Hero";
import { SampleResult } from "@/components/sections/SampleResult";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { UseCases } from "@/components/sections/UseCases";
import { Features } from "@/components/sections/Features";
import { Metrics } from "@/components/sections/Metrics";
import { Pricing } from "@/components/sections/Pricing";
import { Faq } from "@/components/sections/Faq";
import { FinalCta } from "@/components/sections/FinalCta";
import { Divider } from "@/components/ui/Divider";
import Link from "next/link";
import { SITE, FAQS } from "@/lib/site";
import { safeJsonLd } from "@/lib/json-ld";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#website`,
      name: SITE.name,
      url: SITE.url,
      description: SITE.description,
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE.url}/#software`,
      name: SITE.name,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web",
      url: SITE.url,
      description: SITE.description,
      isPartOf: { "@id": `${SITE.url}/#website` },
      offers: [
        {
          "@type": "Offer",
          name: "Free",
          price: "0",
          priceCurrency: "USD",
          description: "3 transcripts per day, up to 5 minutes, no account required",
        },
        {
          "@type": "Offer",
          name: "Pro monthly",
          price: "8",
          priceCurrency: "USD",
          description: "300 transcripts and 900 transcription minutes per month",
        },
      ],
      featureList: [
        "Transcribe TikTok videos to text",
        "Map Hook, audience pain, offer or solution, Proof, and CTA to transcript evidence",
        "Save transcripts to an opt-in searchable Library",
        "Compare up to 3 short videos free or 10 with Pro",
        "Export an evidence CSV or client-ready Markdown brief",
        "Transcribe public Instagram Reels in beta",
        "30+ languages auto-detected",
        ".srt and .vtt subtitle export",
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE.url}/#faq`,
      isPartOf: { "@id": `${SITE.url}/#website` },
      mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <Header />
      <main id="top">
        <Hero />
        <Divider />
        <SampleResult />
        <Divider />
        <HowItWorks />
        <Divider />
        <UseCases />
        <Divider />
        <Features />
        <Divider />
        <Metrics />
        <Divider />
        <Pricing />
        <Divider />
        <Faq />
        <section className="px-6 pb-12" aria-labelledby="more-free-tools">
          <div className="mx-auto max-w-[720px] text-center">
            <h2 id="more-free-tools" className="mb-3 text-lg font-bold text-ink">
              More free TikTok tools
            </h2>
            <p className="text-sm leading-6 text-muted">
              Need a ready-to-film outline? Try the{" "}
              <Link href="/tiktok-script-generator" className="text-irislight underline decoration-iris/35 underline-offset-4">
                free online TikTok script generator
              </Link>
              , or follow the guide to{" "}
              <Link href="/translate-tiktok-from-russian" className="text-irislight underline decoration-iris/35 underline-offset-4">
                translate a TikTok video from Russian
              </Link>
              .
            </p>
          </div>
        </section>
        <Divider />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
