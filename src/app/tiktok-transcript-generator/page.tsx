import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { TranscribeTool } from "@/components/TranscribeTool";
import { CANONICAL_HOST } from "@/lib/canonical-host";
import { safeJsonLd } from "@/lib/json-ld";

const PATH = "/tiktok-transcript-generator";
const CANONICAL_URL = `https://${CANONICAL_HOST}${PATH}`;
const TITLE = "Free TikTok Transcript Generator — Online, No Sign-Up";
const DESCRIPTION =
  "Generate a free transcript from any public TikTok link in this online tool: editable text, timestamps when available, and one-click TXT copy. No sign-up.";

// Page-specific FAQ. Every answer must stay literally true of the enforced free
// tier (3 transcriptions/day, up to 5 minutes each, no account; SRT/VTT is paid).
const FAQ = [
  {
    q: "Is this TikTok transcript generator free?",
    a: "Yes. The free tier covers three transcriptions per day, each up to five minutes, with no account and no card. Copying and downloading the TXT transcript stays free; SRT and VTT subtitle export unlock on a paid plan.",
  },
  {
    q: "Does the generator run online in the browser?",
    a: "Yes. Everything happens on this page. Paste a public TikTok video URL, press the transcribe button, and the transcript appears below — there is nothing to install and no desktop software.",
  },
  {
    q: "Which TikTok links can be transcribed?",
    a: "Publicly viewable TikTok video URLs. Private accounts, deleted videos, age-gated posts, and region-locked links cannot be fetched, so they return an error instead of a transcript.",
  },
  {
    q: "How accurate is the generated transcript?",
    a: "Automatic speech recognition handles clear speech well but can mishear names, numbers, slang, and words under music or overlapping speakers. Treat every result as an editable draft and check important wording against the video.",
  },
  {
    q: "Do I get timestamps with the transcript?",
    a: "When the transcription service returns reliable timed segments, the result can be switched to a timestamped view with one click. When timing is unavailable, the page shows plain text instead of inventing timecodes.",
  },
  {
    q: "How is this page different from the script extractor?",
    a: "This generator returns the spoken words as editable text. The TikTok script extractor goes one step further and maps a Hook, Problem, Solution, Proof, and CTA draft onto that transcript for structure review.",
  },
];

const RELATED = [
  {
    href: "/tiktok-transcript-with-timestamps",
    title: "TikTok Transcript with Timestamps",
    desc: "Review every spoken line next to its source time — built for quote checks and edit notes.",
  },
  {
    href: "/tiktok-script-extractor",
    title: "TikTok Script Extractor",
    desc: "Turn the same transcript into a reviewable Hook, Problem, Solution, Proof, and CTA draft.",
  },
  {
    href: "/tiktok-transcript-generator-alternatives",
    title: "TikTok Transcript Generator Alternatives",
    desc: "Compare other tools by free limits, pricing model, and workflow before committing.",
  },
  {
    href: "/tiktok-subtitle-downloader",
    title: "TikTok Subtitle Downloader",
    desc: "Convert the timed result into editable SRT, VTT, or TXT caption files.",
  },
] as const;

export function generateMetadata(): Metadata {
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: CANONICAL_URL },
    openGraph: {
      title: TITLE,
      description: DESCRIPTION,
      url: CANONICAL_URL,
    },
    twitter: {
      card: "summary_large_image",
      title: TITLE,
      description: DESCRIPTION,
    },
  };
}

export default function TikTokTranscriptGeneratorPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "@id": `${CANONICAL_URL}#software`,
        name: "ReelTranscript TikTok Transcript Generator",
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web",
        url: CANONICAL_URL,
        description: DESCRIPTION,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: [
          "Generate transcript text from a public TikTok video URL",
          "Copy or download the transcript as TXT for free",
          "Switch to a timestamped view when timed segments are available",
          "Free tier: 3 transcripts per day, up to 5 minutes each, no account",
        ],
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${CANONICAL_URL}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "ReelTranscript",
            item: `https://${CANONICAL_HOST}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "TikTok Transcript Generator",
            item: CANONICAL_URL,
          },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${CANONICAL_URL}#faq`,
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
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <main id="top">
        {/* Hero — the working tool is the first screen. */}
        <section className="relative overflow-hidden px-6 pb-[72px] pt-[88px]">
          <div className="glow-hero" />
          <div className="relative z-10 mx-auto max-w-[1100px] text-center">
            <div className="mb-5 flex justify-center">
              <SectionLabel>Free Online Tool</SectionLabel>
            </div>
            <h1 className="h-display mx-auto mb-4 max-w-[900px] text-[2rem] font-extrabold text-ink sm:text-[2.6rem] lg:text-[3.2rem]">
              Free TikTok Transcript <span className="text-irislight">Generator</span>
            </h1>
            <p className="mx-auto mb-8 max-w-[620px] text-[17px] leading-[1.7] text-muted">
              Paste a public TikTok link to create clean, editable transcript text online — free,
              with timestamps when available and one-click TXT copy.
            </p>
            <div className="mx-auto max-w-[960px]">
              <TranscribeTool
                compact
                trackLocation="tiktok_transcript_generator"
                placeholder="https://www.tiktok.com/@creator/video/..."
              />
            </div>
            <p className="mt-4 text-[13px] text-muted">Free · Online · No sign-up needed</p>
          </div>
        </section>

        {/* Breadcrumb */}
        <div className="mx-auto max-w-[1100px] px-6 pb-5">
          <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
            <Link href="/" className="text-irislight">
              ReelTranscript
            </Link>
            <span className="mx-1.5">›</span>
            <span>TikTok Transcript Generator</span>
          </nav>
        </div>

        <hr className="mx-6 border-none border-t border-linesub" />

        {/* Copy below is written fresh for this page so it does not duplicate the
            homepage product page, the alternatives comparison, or the blog tutorials. */}
        <section className="px-6 py-[72px]">
          <div className="legal-prose mx-auto max-w-[760px]">
            <h2>What this TikTok transcript generator does</h2>
            <p>
              It turns the audio of a public TikTok video into the exact spoken words as editable
              text. Nothing is summarized or paraphrased: you get the full speech, the
              auto-detected language, and a copy you can paste into notes, docs, captions, or an AI
              prompt. When the transcription service returns timed segments, the same result can be
              flipped into a timestamped view without transcribing again.
            </p>

            <h2>How to generate a transcript from a TikTok link</h2>
            <ol>
              <li>Copy the video URL from the TikTok app share sheet or your browser address bar.</li>
              <li>Paste it into the field at the top of this page and press “Transcribe Now — Free”.</li>
              <li>Wait a few seconds while the audio is fetched and transcribed.</li>
              <li>Copy the text, download it as .txt, or switch to the timestamped view to verify wording.</li>
            </ol>

            <h2>What the result includes</h2>
            <ul>
              <li>The complete spoken text, editable and ready to copy or download as .txt</li>
              <li>The detected spoken language, shown beside the result</li>
              <li>Timed segments when available, with a plain/timestamped view toggle</li>
              <li>Free TXT copy and download; SRT and VTT subtitle files unlock on a paid plan</li>
              <li>Optional sign-in, only if you want to save the result to your Library</li>
            </ul>

            <h2>Free limits, stated plainly</h2>
            <p>
              The free tier allows three transcriptions per day, each covering videos up to five
              minutes, with no account and no card. The allowance resets daily. Longer videos,
              subtitle exports, and batch work live on the paid plans — the{" "}
              <Link href="/#pricing" className="text-irislight">
                pricing section
              </Link>{" "}
              lists the current limits and prices.
            </p>

            <h2>Generator, timestamped transcript, or script extractor?</h2>
            <p>
              Stay on this page when the job is the words themselves. If every claim needs to point
              back to a moment in the video, the{" "}
              <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">
                TikTok transcript with timestamps
              </Link>{" "}
              workflow keeps each spoken line beside its source time. If you are auditing how a
              video argues — hook, pain, solution, proof, call to action — the{" "}
              <Link href="/tiktok-script-extractor" className="text-irislight">
                TikTok script extractor
              </Link>{" "}
              maps those fields onto the same transcript. And if you are still evaluating vendors,
              the{" "}
              <Link href="/tiktok-transcript-generator-alternatives" className="text-irislight">
                alternatives comparison
              </Link>{" "}
              lists other tools with their free limits and pricing models.
            </p>

            <h2>Getting a cleaner result from this generator</h2>
            <ul>
              <li>
                Paste the canonical tiktok.com URL of a public video rather than a shortened share
                link from another host.
              </li>
              <li>
                Expect lower accuracy on music-heavy edits, overlapping speakers, heavy accents, and
                crosstalk — check those lines first.
              </li>
              <li>Verify names, numbers, prices, and quotes against the video before you publish or cite them.</li>
              <li>A generated transcript is a working aid, not certified legal or broadcast transcription.</li>
            </ul>

            <h2>Frequently asked questions</h2>
            {FAQ.map((item) => (
              <div key={item.q}>
                <h3>{item.q}</h3>
                <p>{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Related workflows */}
        <section className="px-6 pb-[72px]">
          <div className="mx-auto max-w-[1100px]">
            <SectionLabel>Related Workflows</SectionLabel>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {RELATED.map((card) => (
                <Link
                  key={card.href}
                  href={card.href}
                  className="block rounded-xl border border-line bg-surface p-[18px] transition-colors hover:border-iris"
                >
                  <div className="mb-1 text-sm font-semibold text-body">{card.title}</div>
                  <div className="text-[13px] text-muted">{card.desc}</div>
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
