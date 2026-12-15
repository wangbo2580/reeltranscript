import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { safeJsonLd } from "@/lib/json-ld";
import { SITE } from "@/lib/site";
import { CANONICAL_HOST } from "@/lib/canonical-host";

// Transparent first-party review page: an honest evaluation of ReelTranscript
// written by the team that builds it — what the tool does well, where it
// fails, how we verify claims, and when another approach is the better pick.
// It deliberately links to the working transcript page rather than duplicating
// it, and no paragraph repeats the homepage or the sibling tool pages.
const PATH = "/reeltranscript-review";
const TITLE = "ReelTranscript Review — A Transparent First-Party Evaluation";
const DESCRIPTION =
  "An honest first-party review of ReelTranscript: what the TikTok transcript tool does well, where it fails, how we verify accuracy claims, and when to use something else.";

// Self-referencing canonical pinned to the production host.
const CANONICAL_URL = `https://${CANONICAL_HOST}${PATH}`;

// Page-local FAQ. The plain-text `a` mirrors the visible answer and feeds the
// FAQPage JSON-LD; `aJsx` renders the same answer with in-page links.
type Faq = { q: string; a: string; aJsx?: ReactNode };
const FAQ: Faq[] = [
  {
    q: "Is this review really written by ReelTranscript itself?",
    a: "Yes — and that is the point of labeling it. Most 'reviews' of this tool are affiliate pages that earn a commission and have never run a transcript through the product. We build it, so we know exactly where it is strong and where it fails; this page states both, and the fair-use limits are on the pricing section of the homepage, not hidden behind a signup.",
  },
  {
    q: "How accurate is the transcription, honestly?",
    aJsx: (
      <>
        On clear single-speaker audio the transcript is close enough to quote after a quick
        check. Errors cluster around proper nouns, brand names, slang, loud music beds, and
        overlapping speakers — on those videos the raw output needs a human pass. Every result
        ships with an inline AI disclaimer for exactly this reason, and the{" "}
        <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">
          timestamps workflow
        </Link>{" "}
        is the fastest way to verify a quote against the moment it was said.
      </>
    ),
    a: "On clear single-speaker audio the transcript is close enough to quote after a quick check. Errors cluster around proper nouns, brand names, slang, loud music beds, and overlapping speakers — on those videos the raw output needs a human pass. Every result ships with an inline AI disclaimer for exactly this reason, and the timestamps workflow is the fastest way to verify a quote against the moment it was said.",
  },
  {
    q: "When is ReelTranscript the wrong tool?",
    aJsx: (
      <>
        Three honest cases. Private, deleted, or region-locked videos cannot be fetched at all.
        If your job is auditing ad structure rather than reading the words, the{" "}
        <Link href="/tiktok-script-extractor" className="text-irislight">
          script extractor
        </Link>{" "}
        review view fits better than raw text. And if you need human-verified, legally safe
        transcripts of long interviews, a professional transcription service is the right
        purchase — ours is an AI draft, not a certified record. Before committing either way,
        the{" "}
        <Link href="/tiktok-transcript-generator-alternatives" className="text-irislight">
          tool comparison
        </Link>{" "}
        sets the free limits, pricing, and exports beside other options.
      </>
    ),
    a: "Three honest cases. Private, deleted, or region-locked videos cannot be fetched at all. If your job is auditing ad structure rather than reading the words, the script extractor review view fits better than raw text. And if you need human-verified, legally safe transcripts of long interviews, a professional transcription service is the right purchase — ours is an AI draft, not a certified record. Before committing either way, the tool comparison sets the free limits, pricing, and exports beside other options.",
  },
  {
    q: "What does the tool do with my data?",
    a: "Fetched audio is temporary: ownership checks and a 30-minute time-to-live delete it, with a one-day bucket lifecycle rule as a backstop. Transcripts stay on your device unless you explicitly save them to your Library, and operational metrics are daily aggregate counters that never store a URL, transcript text, account id, email, or raw IP address.",
  },
];

// JSON-LD mirrors only the copy visible on this page.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Review",
      name: TITLE,
      url: CANONICAL_URL,
      description: DESCRIPTION,
      itemReviewed: {
        "@type": "SoftwareApplication",
        name: "ReelTranscript",
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web",
        url: SITE.url,
      },
      author: { "@type": "Organization", name: SITE.name, url: SITE.url },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "ReelTranscript", item: SITE.url },
        { "@type": "ListItem", position: 2, name: TITLE, item: CANONICAL_URL },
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

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL_URL },
  openGraph: {
    title: `${TITLE} | ReelTranscript`,
    description: DESCRIPTION,
    url: PATH,
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | ReelTranscript`,
    description: DESCRIPTION,
  },
};

export default function ReelTranscriptReviewPage() {
  return (
    <>
      <Header />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <main id="top">
        {/* Hero — the disclosure is the headline, not a hidden footnote. */}
        <section className="relative overflow-hidden px-6 pb-[72px] pt-[88px]">
          <div className="glow-hero" />
          <div className="relative z-10 mx-auto max-w-[1100px] text-center">
            <div className="mb-5 flex justify-center">
              <SectionLabel>First-Party Review</SectionLabel>
            </div>
            <h1 className="h-display mx-auto mb-4 max-w-[900px] text-[2rem] font-extrabold text-ink sm:text-[2.6rem] lg:text-[3.2rem]">
              ReelTranscript Review — <span className="text-irislight">By the People Who Built It</span>
            </h1>
            <p className="mx-auto mb-8 max-w-[620px] text-[17px] leading-[1.7] text-muted">
              Disclosure up front: this is a first-party evaluation, not an independent one.
              Read what we think the tool is good at, where it genuinely fails, and how to check
              our claims yourself.
            </p>
          </div>
        </section>

        {/* Breadcrumb */}
        <div className="mx-auto max-w-[1100px] px-6 pb-5">
          <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
            <Link href="/" className="text-irislight">
              ReelTranscript
            </Link>
            <span className="mx-1.5">›</span>
            <span>Review</span>
          </nav>
        </div>

        <hr className="mx-6 border-none border-t border-linesub" />

        {/* Body copy — written fresh for this page only; the tool itself lives
            on /tiktok-transcript and is linked, not duplicated. */}
        <section className="px-6 py-[72px]">
          <article className="legal-prose mx-auto max-w-[760px]">
            <p>
              Almost every "ReelTranscript review" you can find online is an affiliate page that
              earns a commission and has never run a video through the product. This page is the
              opposite: a first-party evaluation written by the team that maintains it, with the
              conflicts of interest stated instead of hidden. We have an obvious incentive to
              sound good — so every strength below names the check you can run yourself, and
              every failure mode is one we have watched happen.
            </p>

            <h2>How we evaluate our own tool</h2>
            <p>Three criteria, applied to public TikTok links, in the order a real job hits them:</p>
            <ol>
              <li>
                <strong>Reach:</strong> does the link resolve at all? Private accounts, deleted
                posts, and region-locked videos are unreachable for every tool in this category,
                ours included — the honest answer is a clean failure message, not invented text.
              </li>
              <li>
                <strong>Verbatim fidelity:</strong> does the transcript contain what was
                actually said, in order? We treat the spoken words as ground truth and score
                errors where they cluster: proper nouns, brand names, slang, music beds, and
                overlapping speakers.
              </li>
              <li>
                <strong>Verifiability:</strong> can you check the output? Each result keeps a
                plain-text record you can copy, and when segment timing is available you can
                read every line beside its source time.
              </li>
            </ol>

            <h2>What it is genuinely good at</h2>
            <ul>
              <li>
                <strong>Fast verbatim reading:</strong> a public link becomes readable,
                editable text in the browser, with the first three transcripts each day free and
                no account. You can run that check right now on the{" "}
                <Link href="/tiktok-transcript" className="text-irislight">
                  TikTok transcript tool
                </Link>{" "}
                — paste any public video and compare the reading against the audio yourself.
              </li>
              <li>
                <strong>Clean failure handling:</strong> when a link cannot be fetched or a
                daily limit is reached, the tool says so plainly instead of returning plausible
                garbage.
              </li>
              <li>
                <strong>Evidence-style workflows:</strong> every structural claim — hook,
                problem, solution, proof, CTA — is tied back to a transcript line rather than
                summarized away, which is what makes audits and quote checks practical.
              </li>
              <li>
                <strong>Private defaults:</strong> transcripts stay on your device unless you
                explicitly save them; fetched audio is deleted on a 30-minute time-to-live.
              </li>
            </ul>

            <h2>Where it fails — plainly</h2>
            <ul>
              <li>
                <strong>Accent and music errors are real:</strong> heavy accents, loud music
                beds, and overlapping speakers are where misrecognitions concentrate. Budget a
                human review pass for any transcript you intend to publish.
              </li>
              <li>
                <strong>Free limits are tight by design:</strong> three transcripts per day,
                five minutes per video. Heavy daily use needs a paid plan — the{" "}
                <Link href="/tiktok-transcript-generator-alternatives" className="text-irislight">
                  tool comparison
                </Link>{" "}
                sets these numbers beside the competition so you can judge rather than trust us.
              </li>
              <li>
                <strong>It is a draft, not a record:</strong> the output is AI-generated. For
                legal, medical, or certified contexts, hire a human transcription service.
              </li>
              <li>
                <strong>Text inside frames is invisible to it:</strong> on-screen captions,
                overlays, and stickers are graphics, not speech — they never appear in the
                transcript.
              </li>
            </ul>

            <h2>How to verify our claims yourself</h2>
            <ol>
              <li>
                Pick a public TikTok with clear single-speaker audio and run it through the{" "}
                <Link href="/tiktok-transcript" className="text-irislight">
                  transcript tool
                </Link>
                . Read the result against the video — this tests reach and fidelity in one step.
              </li>
              <li>
                Repeat with a noisy video: strong music, fast slang, multiple speakers. This
                shows you the failure modes before they cost you time on a real job.
              </li>
              <li>
                For quotes you plan to cite, use the{" "}
                <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">
                  timestamped transcript workflow
                </Link>{" "}
                to anchor each line to the second it was spoken.
              </li>
              <li>
                If your workflow ends at captions rather than reading, the{" "}
                <Link href="/tiktok-subtitle-downloader" className="text-irislight">
                  subtitle downloader
                </Link>{" "}
                shows whether the timing data survives the trip into SRT or VTT files.
              </li>
            </ol>

            <h2>Verdict</h2>
            <p>
              For reading and working with the spoken words of public TikTok videos — research,
              ad review, repurposing, accessibility — this tool does the job honestly: verbatim
              text, plain failures, evidence-linked structure, private defaults. For certified
              transcripts, invisible sources, or zero-review publishing, it is the wrong tool,
              and we would rather say so here than read it in a third-party review later. If
              that reading is the job, start on the{" "}
              <Link href="/tiktok-transcript" className="text-irislight">
                TikTok transcript page
              </Link>
              .
            </p>

            <h2>Frequently asked questions</h2>
            {FAQ.map((item) => (
              <div key={item.q}>
                <h3>{item.q}</h3>
                {item.aJsx ?? <p>{item.a}</p>}
              </div>
            ))}

            <p className="mt-8 text-[13px] text-muted">\              Transcripts are AI-generated and may contain errors. ReelTranscript is not
              affiliated with, endorsed by, or sponsored by TikTok or ByteDance. TikTok is a
              trademark of ByteDance Ltd.
            </p>
          </article>
        </section>
      </main>
      <Footer />
    </>
  );
}
