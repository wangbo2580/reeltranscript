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
import { SITE, FAQS } from "@/lib/site";
import { HOME_FAQ_EXTRAS } from "@/components/sections/home-faq-extras";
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
      mainEntity: [...FAQS, ...HOME_FAQ_EXTRAS].map((f) => ({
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
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
