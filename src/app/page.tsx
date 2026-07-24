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
import { safeJsonLd } from "@/lib/json-ld";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: SITE.name,
  applicationCategory: "MultimediaApplication",
  operatingSystem: "Web",
  url: SITE.url,
  description: SITE.description,
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  featureList: [
    "Transcribe TikTok videos to text",
    "Extract Hook, Problem, Solution, Proof, and CTA",
    "Save transcripts to an opt-in searchable Library",
    "Compare up to 10 short videos in a batch",
    "Transcribe public Instagram Reels in beta",
    "30+ languages auto-detected",
    ".srt subtitle export",
  ],
};

const faqLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(faqLd) }}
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
