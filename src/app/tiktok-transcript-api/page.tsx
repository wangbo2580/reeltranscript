import type { Metadata } from "next";
import Link from "next/link";
import { ApiInterestCta } from "@/components/ApiInterestCta";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { safeJsonLd } from "@/lib/json-ld";

export const metadata: Metadata = {
  title: "TikTok Transcript API — Request Early Access",
  description:
    "Request early access to a planned TikTok transcript API for public-video transcription, timestamps, structured errors, and usage-based workflows.",
  alternates: { canonical: "/tiktok-transcript-api" },
  openGraph: {
    title: "TikTok Transcript API — Early Access",
    description:
      "Tell us your expected volume and workflow while we build toward a reliable public TikTok transcript API.",
    url: "/tiktok-transcript-api",
  },
};

const FAQ = [
  {
    q: "Is the ReelTranscript public API available now?",
    a: "Not yet. This page collects concrete early-access demand while the public authentication, quota, error, reliability, and billing contract is being prepared.",
  },
  {
    q: "What should I include in an early-access request?",
    a: "Describe the workflow, expected requests per day or month, whether you need polling or callbacks, required output fields, acceptable latency, and whether failed requests must be unbilled.",
  },
  {
    q: "Which videos would the API support?",
    a: "The intended scope is publicly accessible individual TikTok videos. Private, removed, restricted, photo-only, silent, or provider-blocked posts cannot be promised as successful inputs.",
  },
];

export default function TikTokTranscriptApiPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: "TikTok Transcript API Early Access",
        description: metadata.description,
        url: "https://reeltranscript.com/tiktok-transcript-api",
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
        dangerouslySetInnerHTML={{ __html: safeJsonLd(structuredData) }}
      />
      <main>
        <section className="relative overflow-hidden px-6 pb-16 pt-[88px]">
          <div className="glow-hero" />
          <div className="relative z-10 mx-auto max-w-4xl text-center">
            <div className="mb-5 flex justify-center"><SectionLabel>Early access</SectionLabel></div>
            <h1 className="h-display text-[2.1rem] font-extrabold text-ink sm:text-[3rem]">
              TikTok Transcript <span className="text-irislight">API</span>
            </h1>
            <p className="mx-auto mb-7 mt-4 max-w-2xl text-[17px] leading-7 text-muted">
              We are validating a public, usage-based API for teams and agents that need
              structured transcript access—not pretending the current website endpoint is a
              production developer contract.
            </p>
            <ApiInterestCta />
            <p className="mt-3 text-xs text-muted">No API key is issued yet. Requests are used to prioritize the public contract and canary group.</p>
          </div>
        </section>

        <section className="mx-auto grid max-w-5xl gap-12 px-6 pb-20 lg:grid-cols-[minmax(0,1fr)_320px]">
          <article className="legal-prose">
            <h2>The job we are building toward</h2>
            <p>
              Developers should be able to submit a public TikTok video URL and receive a
              transcript, language, timestamps when available, and a stable source status. A
              useful contract also needs predictable authentication, quotas, rate limits,
              idempotency, structured errors, and a clear rule that failed work is not charged.
            </p>

            <h2>Tell us the volume and reliability you actually need</h2>
            <p>
              A generic waitlist does not help define an API. Early-access requests should state
              the daily or monthly request volume, workflow, latency tolerance, required fields,
              retry behavior, callback needs, and willingness to pay for completed requests.
              These inputs determine the first useful API surface and its operating economics.
            </p>

            <h2>Candidate workflows</h2>
            <ul>
              <li>Creator or brand monitoring over a known list of public video URLs</li>
              <li>Transcript ingestion for RAG, search, classification, and research systems</li>
              <li>Batch campaign analysis with source-linked Hook, Problem, Solution, Proof, and CTA fields</li>
              <li>Automation that turns completed transcripts into briefs, captions, or review queues</li>
            </ul>

            <h2>What early access will not promise</h2>
            <p>
              Public availability does not remove platform restrictions. Private, deleted,
              region-blocked, age-restricted, photo-only, silent, or provider-blocked posts may
              remain unavailable. Early access will not claim universal coverage, perfect
              accuracy, fixed latency, or production SLA until those properties are measured.
            </p>

            <h2>Frequently asked questions</h2>
            {FAQ.map((item) => (
              <div key={item.q}><h3>{item.q}</h3><p>{item.a}</p></div>
            ))}
          </article>

          <aside className="h-fit rounded-xl border border-iris/30 bg-overlay p-5">
            <h2 className="text-base font-bold text-ink">Need transcripts today?</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              The browser workflow is available now for individual URLs and batches. Use it while
              the public developer contract is being validated.
            </p>
            <Link href="/" className="mt-4 inline-flex text-sm font-semibold text-irislight underline underline-offset-4">
              Open the TikTok transcript tool
            </Link>
            <Link href="/batch" className="mt-3 block text-sm font-semibold text-irislight underline underline-offset-4">
              Compare a batch of videos
            </Link>
          </aside>
        </section>
      </main>
      <Footer />
    </>
  );
}
