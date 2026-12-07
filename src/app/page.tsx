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
import Link from "next/link";
import { Divider } from "@/components/ui/Divider";
import { FileTranscribeTool } from "@/components/tools/FileTranscribeTool";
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
        "Transcribe public Instagram Reels",
        "Upload audio files (MP3, M4A, WAV, AAC, OGG) for transcription",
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
      <section id="upload" className="mx-auto w-full max-w-3xl px-4 py-14 sm:py-16">
        <h2 className="text-center text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Or transcribe an uploaded file
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-[15px] leading-[1.7] text-body">
          No link? Upload an MP3, M4A, WAV, AAC, or OGG recording and get the same transcript with
          TXT export — SRT/VTT subtitles unlock with minute credits or Pro. Free: 3 transcripts a
          day, up to 5 minutes each. Have a video file?{" "}
          <Link
            href="/tools/audio-extractor"
            className="font-semibold text-irislight hover:underline"
          >
            Extract the audio in your browser first
          </Link>
          .
        </p>
        <div className="mt-8">
          <FileTranscribeTool />
        </div>
      </section>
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
