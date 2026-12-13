import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { safeJsonLd } from "@/lib/json-ld";
import { SITE } from "@/lib/site";

const PATH = "/tiktok-transcript-generator-alternatives";

const OPTIONS = [
  {
    name: "ReelTranscript",
    bestFor: "Source-linked transcripts, timestamps, translation, and multi-video evidence workflows",
    freeAccess: "3 transcripts per day without an account; 1 translated TikTok per day",
    paidAccess: "$8/month or $59/year for higher transcript, translation, batch, and library limits",
    workflow: "Single URL, subtitle exports, script evidence, saved library, and batch comparison",
    href: "/tiktok-transcript-generator",
    internal: true,
  },
  {
    name: "TokScript",
    bestFor: "A dedicated TikTok transcript library with batch and developer-oriented options",
    freeAccess: "Its public pricing page lists 5 transcriptions per day",
    paidAccess: "$10/month or $39/year on the public pricing page checked September 18, 2026",
    workflow: "Transcript generation, history/library, batch tools, and advertised API or MCP access",
    href: "https://tokscript.com/pricing",
    internal: false,
  },
  {
    name: "GetTheScript",
    bestFor: "Credit-pack buyers who prefer one-time usage instead of a subscription",
    freeAccess: "Its public pricing page lists 3 short videos per day",
    paidAccess: "Public credit packs start at $9.99 for 200 credits",
    workflow: "TikTok transcript extraction with usage-based credit packs",
    href: "https://getthescript.app/pricing",
    internal: false,
  },
  {
    name: "TranscribeVideo.ai",
    bestFor: "People comparing TikTok with broader social-video transcription workflows",
    freeAccess: "Its public pricing page lists 10 videos per week, up to 2 per request and 10 minutes each",
    paidAccess: "$13.50/month or $70/year on the public pricing page checked September 18, 2026",
    workflow: "Multi-platform transcription, batch requests, exports, and longer limits on paid plans",
    href: "https://transcribevideo.ai/pricing",
    internal: false,
  },
  {
    name: "AnyToSpeech",
    bestFor: "A translation-first workflow across many languages",
    freeAccess: "Its TikTok translation page lists 3 free translations per month",
    paidAccess: "See the vendor's current plan page for live limits and pricing",
    workflow: "Translate a TikTok URL or upload into text in 30+ languages",
    href: "https://anytospeech.com/tiktok-translation",
    internal: false,
  },
] as const;

const FAQ = [
  {
    q: "What is the best TikTok transcript generator alternative?",
    a: "It depends on the job. Compare URL support, time limits, timestamps, exports, translation, batch size, saved history, and whether you prefer a subscription or credit pack. Test the same rights-cleared video before moving a real workflow.",
  },
  {
    q: "Are these transcript tools ranked by accuracy?",
    a: "No. This guide does not publish an accuracy ranking because we did not run a controlled, language-balanced benchmark. The table compares public product and pricing information available on September 18, 2026.",
  },
  {
    q: "Can I try ReelTranscript without signing up?",
    a: "Yes. The free transcript workflow currently allows three public TikTok transcripts per day without an account. Translation has a separate free limit of one TikTok per day.",
  },
  {
    q: "What should an agency test before paying?",
    a: "Use a representative set containing accents, names, music, overlapping speech, and longer clips. Record successful URLs, material word errors, timing quality, correction time, export fit, and failure handling—not only whether a demo returns text.",
  },
];

export const metadata: Metadata = {
  title: "TikTok Script Generator Alternatives: 5 Free Tools Compared",
  description:
    "Side-by-side comparison of 5 TikTok script generator alternatives — free limits, pricing, exports. ReelTranscript free: 3 transcripts a day, no account.",
  alternates: { canonical: PATH },
  openGraph: {
    title: "TikTok Script Generator Alternatives: 5 Free Tools Compared",
    description:
      "Side-by-side comparison of 5 TikTok script generator alternatives — free limits, pricing, exports. ReelTranscript free: 3 transcripts a day, no account.",
    url: PATH,
  },
  twitter: {
    card: "summary_large_image",
    title: "TikTok Script Generator Alternatives: 5 Free Tools Compared",
    description:
      "Side-by-side comparison of 5 TikTok script generator alternatives — free limits, pricing, exports. ReelTranscript free: 3 transcripts a day, no account.",
  },
};

export default function TikTokTranscriptGeneratorAlternativesPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: "TikTok Transcript Generator Alternatives",
        description: metadata.description,
        dateModified: "2026-09-18",
        mainEntityOfPage: `${SITE.url}${PATH}`,
        author: { "@type": "Organization", name: SITE.name },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE.url },
          { "@type": "ListItem", position: 2, name: "TikTok Transcript Generator Alternatives", item: `${SITE.url}${PATH}` },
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <main>
        <section className="relative overflow-hidden px-6 pb-14 pt-[88px]">
          <div className="glow-hero" />
          <div className="relative z-10 mx-auto max-w-4xl text-center">
            <div className="mb-5 flex justify-center"><SectionLabel>Decision guide · Updated September 18, 2026</SectionLabel></div>
            <h1 className="h-display text-[2.1rem] font-extrabold text-ink sm:text-[3rem]">
              TikTok Transcript Generator <span className="text-irislight">Alternatives</span>
            </h1>
            <p className="mx-auto mt-4 max-w-3xl text-[17px] leading-7 text-muted">
              Five options compared by the workflow you can verify before paying: free limits,
              pricing model, timestamps, translation, batch handling, and what happens after the transcript is created.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-20">
          <div className="mb-8 rounded-xl border border-iris/25 bg-overlay p-5 text-sm leading-6 text-muted">
            <strong className="text-ink">Methodology:</strong> we checked each vendor&apos;s public product or pricing page on September 18, 2026. Vendor statements are not an independent audit. We did not run a controlled accuracy benchmark, so this guide does not rank transcription quality. Prices and limits can change; verify them on the linked source before purchasing.
          </div>

          <div className="overflow-x-auto rounded-xl border border-line bg-surface">
            <table className="min-w-[900px] w-full border-collapse text-left text-sm">
              <thead className="bg-overlay text-ink">
                <tr>
                  <th className="p-4">Tool</th>
                  <th className="p-4">Best fit</th>
                  <th className="p-4">Free access</th>
                  <th className="p-4">Paid model</th>
                  <th className="p-4">Workflow emphasis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-muted">
                {OPTIONS.map((option) => (
                  <tr key={option.name} className="align-top">
                    <td className="p-4 font-semibold text-ink">
                      {option.internal ? (
                        <Link href={option.href} className="text-irislight underline underline-offset-4">{option.name}</Link>
                      ) : (
                        <a href={option.href} target="_blank" rel="noreferrer" className="text-irislight underline underline-offset-4">{option.name}</a>
                      )}
                    </td>
                    <td className="p-4 leading-6">{option.bestFor}</td>
                    <td className="p-4 leading-6">{option.freeAccess}</td>
                    <td className="p-4 leading-6">{option.paidAccess}</td>
                    <td className="p-4 leading-6">{option.workflow}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <article className="legal-prose mx-auto mt-14 max-w-4xl">
            <h2>Choose the workflow before you choose the tool</h2>
            <p>
              A creator who needs one editable transcript is solving a different problem from an agency reviewing ten ads or a researcher retaining timestamped evidence. Start with the next action: copy text, publish subtitles, translate speech, compare scripts, or preserve a source-linked record. Then test the smallest plan that completes that action.
            </p>

            <h2>When ReelTranscript is the stronger fit</h2>
            <p>
              ReelTranscript is designed for people who need more than a text box after transcription. Use the <Link href="/tiktok-transcript-with-timestamps">timestamped transcript workflow</Link> to review uncertain lines, the <Link href="/translate-tiktok-video-to-english">TikTok-to-English translator</Link> for bilingual output, or the <Link href="/batch">evidence matrix</Link> to keep each public URL, source status, transcript, and script field attached to the right video.
            </p>
            <p>
              Agencies can follow the <Link href="/use-cases/tiktok-transcript-for-ugc-agencies">UGC agency workflow</Link> to turn a batch into a reviewable client handoff. If you only need the spoken words from one clip, start with the <Link href="/tiktok-transcript-generator">free TikTok transcript generator</Link> and avoid paying for workflow depth you will not use.
            </p>

            <p>
              For more detail on our own tool, see the <Link href="/reeltranscript-review">first-party ReelTranscript review</Link>. It explains the limits of its link-based workflow and what to test on your own clips; it is not an independent rating.
            </p>

            <h2>A fair same-video evaluation</h2>
            <ol>
              <li>Use videos you own or are authorized to process, covering realistic languages, accents, music, names, and lengths.</li>
              <li>Record URL success and failure separately from transcript accuracy.</li>
              <li>Count material errors and the minutes required to produce a client-ready or publishable result.</li>
              <li>Check timestamps, editability, exports, batch provenance, privacy terms, and billing behavior.</li>
              <li>Repeat the test when a provider, plan, or critical workflow changes.</li>
            </ol>

            <h2>Related tools and guides</h2>
            <ul>
              <li>
                <Link href="/tiktok-transcript-generator">TikTok Transcript Generator</Link> — the free generator in the table above: three transcripts a day with no account.
              </li>
              <li>
                <Link href="/tiktok-video-transcript-generator">TikTok Video Transcript Generator</Link> — exports one video as timed subtitles and translations.
              </li>
              <li>
                <Link href="/guides/real-tiktok-transcript">Real TikTok Transcript guide</Link> — two quick checks that a transcript is faithful to the audio and complete.
              </li>
            </ul>

            <h2>Frequently asked questions</h2>
            {FAQ.map((item) => <div key={item.q}><h3>{item.q}</h3><p>{item.a}</p></div>)}
          </article>

          <div className="mx-auto mt-12 max-w-4xl rounded-xl border border-iris/30 bg-overlay p-6 sm:flex sm:items-center sm:justify-between sm:gap-6">
            <div>
              <h2 className="text-lg font-bold text-ink">Run your first same-video test</h2>
              <p className="mt-2 text-sm leading-6 text-muted">Start free with a public TikTok URL, then judge the result against the source.</p>
            </div>
            <Link href="/" className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg bg-iris px-5 text-sm font-semibold text-white hover:bg-irisdeep sm:mt-0">Try ReelTranscript free</Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
