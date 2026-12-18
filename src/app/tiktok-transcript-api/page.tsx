import type { Metadata } from "next";
import Link from "next/link";
import { ApiInterestCta } from "@/components/ApiInterestCta";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { TranscribeTool } from "@/components/TranscribeTool";
import { safeJsonLd } from "@/lib/json-ld";
import { SEARCH_INTENTS } from "@/lib/search-intents";

const searchIntent = SEARCH_INTENTS.transcriptApi;

export const metadata: Metadata = {
  title: searchIntent.title,
  description: searchIntent.description,
  alternates: { canonical: searchIntent.owner },
  openGraph: {
    title: "TikTok Transcript API — Early Access",
    description:
      "Tell us your expected volume and workflow while we build toward a reliable public TikTok transcript API.",
    url: searchIntent.owner,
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

// Illustrative request/response shapes for the contract sections. Fictional
// values only — no real creator, no fabricated metrics or performance claims.
const SAMPLE_REQUEST = `POST /v1/transcripts
{
  "url": "https://www.tiktok.com/@creator/video/...",
  "timestamps": true,
  "language_hint": "auto",
  "webhook_url": "https://yourapp.example/hooks/transcript"
}`;

const SAMPLE_RESPONSE = `{
  "id": "req_01J8ZK3M",
  "status": "completed",
  "video": {
    "url": "https://www.tiktok.com/@creator/video/...",
    "language": "en",
    "duration_seconds": 47
  },
  "transcript": {
    "text": "I used to lose the best customer questions after answering them. Now I save one useful answer and turn it into a short product demo.",
    "segments": [
      {
        "start": 0.0,
        "end": 3.4,
        "text": "I used to lose the best customer questions after answering them."
      },
      {
        "start": 3.4,
        "end": 7.1,
        "text": "Now I save one useful answer and turn it into a short product demo."
      }
    ]
  }
}`;

const ERROR_CODES: { status: string; code: string; meaning: string; retry: string }[] = [
  { status: "400", code: "invalid_url", meaning: "Not a public tiktok.com/@creator/video/ URL", retry: "No — fix the request" },
  { status: "401", code: "unauthorized", meaning: "Missing, expired, or revoked API key", retry: "No — refresh the key" },
  { status: "404", code: "video_unavailable", meaning: "Video removed, private, or region-locked", retry: "No — permanent for that URL" },
  { status: "422", code: "unsupported_video", meaning: "Photo-only or silent post with no usable audio", retry: "No — nothing to transcribe" },
  { status: "429", code: "rate_limited", meaning: "Quota or concurrency limit reached", retry: "Yes — after the Retry-After header" },
  { status: "500", code: "internal_error", meaning: "Unexpected engine failure", retry: "Yes — exponential backoff, capped" },
  { status: "503", code: "provider_unavailable", meaning: "Upstream fetch or transcription provider is down", retry: "Yes — exponential backoff, capped" },
];

export default function TikTokTranscriptApiPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: "TikTok Transcript API Early Access",
        description: metadata.description,
        url: `https://reeltranscript.com${searchIntent.owner}`,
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
            <p className="mx-auto mb-6 mt-4 max-w-2xl text-[15px] leading-6 text-muted">
              Try the on-site engine below — it turns a public TikTok link into a timestamped transcript; the API returns the same result as structured JSON.
            </p>
            <div className="mx-auto max-w-[720px]">
              {/* compact gives this page the seo_page analytics surface and skips
                  the device-local history list below the form. */}
              <TranscribeTool placeholder="https://www.tiktok.com/@creator/video/..." compact />
            </div>
            <p className="mt-3 text-xs text-muted">No API key is issued yet. Requests are used to prioritize the public contract and canary group.</p>
          </div>
        </section>

        <section className="mx-auto grid max-w-5xl gap-12 px-6 pb-20 lg:grid-cols-[minmax(0,1fr)_320px]">
          <article className="legal-prose">
            <p>
              This page plans the public TikTok video transcript API: the same transcription
              engine that already turns a public TikTok link into a timestamped transcript in the
              browser, delivered as structured TikTok transcript JSON for agents, RAG pipelines,
              and automation.
            </p>

            <h2>Planned request contract</h2>
            <p>
              The first surface is a single authenticated endpoint. You submit one public TikTok
              video URL and the API runs the same engine the website uses, returning the
              transcript, the detected language, per-segment timestamps, and a stable source
              status:
            </p>
            <div className="my-6 overflow-x-auto rounded-xl border border-line bg-surface p-5">
              <pre className="whitespace-pre-wrap font-mono text-[13px] leading-6 text-body">
                {SAMPLE_REQUEST}
              </pre>
            </div>
            <p>
              Authentication uses bearer keys issued per workspace. Every request carries an
              idempotency key so a network retry cannot create duplicate work, and polling or
              callback delivery is selected per request. Quotas, rate limits, and error behavior
              are published before early access opens — not discovered in production.
            </p>

            <h2>Sample response: transcript JSON with timestamps</h2>
            <p>
              Every completed request returns TikTok transcript JSON: the full text, the detected
              language, and one segment per timed line, so captions, subtitles, and evidence
              links can be built directly from the response. The shape mirrors what the browser
              tool already shows — plain transcript text for reading, plus a segments array for
              anything that needs timing.
            </p>
            <div className="my-6 overflow-x-auto rounded-xl border border-line bg-surface p-5">
              <div className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-irislight">
                Example response · illustrative only
              </div>
              <pre className="whitespace-pre-wrap font-mono text-[13px] leading-6 text-body">
                {SAMPLE_RESPONSE}
              </pre>
            </div>

            <h2>Structured error codes and retry rules</h2>
            <p>
              Failures return machine-readable codes — never an HTML error page or a silent
              partial result. Each status tells you whether a retry can succeed:
            </p>
            <div className="my-6 overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-iris/[0.08]">
                    <th scope="col" className="border-b border-linesub px-4 py-3 font-semibold text-ink">Status</th>
                    <th scope="col" className="border-b border-linesub px-4 py-3 font-semibold text-ink">Code</th>
                    <th scope="col" className="border-b border-linesub px-4 py-3 font-semibold text-ink">Meaning</th>
                    <th scope="col" className="border-b border-linesub px-4 py-3 font-semibold text-ink">Retry?</th>
                  </tr>
                </thead>
                <tbody className="text-muted">
                  {ERROR_CODES.map((row) => (
                    <tr key={row.code}>
                      <th scope="row" className="border-b border-linesub px-4 py-3 font-mono text-[13px] font-normal text-body">{row.status}</th>
                      <td className="border-b border-linesub px-4 py-3 font-mono text-[13px] text-body">{row.code}</td>
                      <td className="border-b border-linesub px-4 py-3">{row.meaning}</td>
                      <td className="border-b border-linesub px-4 py-3">{row.retry}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul>
              <li>Retry only what the status code says: honor <code>Retry-After</code> on 429, and use exponential backoff with a cap on 5xx.</li>
              <li>4xx responses will not change on retry — fix the request instead of resending it.</li>
              <li>Every retry reuses the same idempotency key, so a transcript that was already delivered is never regenerated or double-counted.</li>
            </ul>

            <h2>Failed work is never billed</h2>
            <p>
              Billing counts completed transcripts only. A fetch that cannot reach the video, an
              unsupported post, or an engine failure returns its structured error and consumes
              nothing from your quota or invoice. The same rule the browser workflow follows —
              failed work is never billed — applies to the API, and retries that end in another
              failure stay unbilled as well.
            </p>

            <h2>Which videos the API can reach</h2>
            <p>
              The intended scope matches the site engine: publicly accessible individual TikTok
              videos in the standard tiktok.com/@creator/video/ format. Private accounts, deleted
              or region-locked posts, age-restricted content, photo-only and silent posts, and
              provider-blocked videos cannot be promised as successful inputs — the API reports
              them with a structured error instead of returning invented text. Public
              availability will not claim universal coverage, perfect accuracy, fixed latency, or
              a production SLA until those properties are measured.
            </p>

            <h2>Request early access</h2>
            <p>
              A generic waitlist does not shape an API. When you request access, describe the
              workflow, the expected requests per day or month, whether you need polling or
              callbacks, the response fields you depend on, acceptable latency, and the volume at
              which TikTok transcript JSON would replace a manual step.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <ApiInterestCta />
              <span className="text-xs text-muted">No API key is issued yet — requests set the public contract and the canary group.</span>
            </div>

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
