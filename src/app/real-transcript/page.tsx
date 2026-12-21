import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { TranscribeTool } from "@/components/TranscribeTool";
import { safeJsonLd } from "@/lib/json-ld";
import { SITE } from "@/lib/site";

const PATH = "/real-transcript";

// Page-specific FAQ. Every answer is visible page content and mirrors the
// FAQPage JSON-LD below — add new entries to both or neither.
const FAQ = [
  {
    q: "What is a real TikTok transcript?",
    a: "The text of what the speaker actually said, transcribed from the video's audio track. It is not the caption text shown on screen, which can be shortened, edited, or missing entirely.",
  },
  {
    q: "How is this different from TikTok's auto-captions?",
    a: "Auto-captions are built for quick viewing, so they often drop filler words, merge sentences, or skip speech under music. A real transcript is produced directly from the audio, so it reflects the spoken words instead of the on-screen text.",
  },
  {
    q: "How do I copy the transcript?",
    a: "Paste a public TikTok video link in the tool at the top of this page. When the result appears, use Copy TXT for the clipboard or Download .txt to save a file. Free results need no account.",
  },
  {
    q: "Can I also get timestamps for each line?",
    a: "Yes. When reliable timing is returned, each spoken segment carries its start time, and the timestamps guide on this site explains how to review quotes against the source video.",
  },
  {
    q: "What if the spoken words are not English?",
    a: "The tool transcribes the detected spoken language first. To read the result in English, the TikTok-to-English translation workflow keeps the original words beside the English text.",
  },
];

export const metadata: Metadata = {
  title: "Real TikTok Transcript: Get What's Actually Said",
  description:
    "Paste a TikTok link and get a real transcript of the words actually spoken — not guessed captions. Copy the text free, no sign-up.",
  alternates: { canonical: PATH },
  openGraph: {
    title: "Real TikTok Transcript: Get What's Actually Said",
    description:
      "Paste a TikTok link and get a real transcript of the words actually spoken — not guessed captions. Copy the text free, no sign-up.",
    url: PATH,
  },
  twitter: {
    card: "summary_large_image",
    title: "Real TikTok Transcript: Get What's Actually Said",
    description:
      "Paste a TikTok link and get a real transcript of the words actually spoken — not guessed captions.",
  },
};

export default function RealTranscriptPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "ReelTranscript Real TikTok Transcript",
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web",
        url: `${SITE.url}${PATH}`,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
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
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <main id="top">
        {/* Hero: H1, exactly one hint sentence, then the transcribe tool. The
            compact mobile paddings keep the tool input inside a 320x568 first
            screen; the section label appears from sm up to save vertical space
            on the smallest devices. */}
        <section className="relative overflow-hidden px-6 pb-10 pt-12 sm:pb-[72px] sm:pt-[88px]">
          <div className="glow-hero" />
          <div className="relative z-10 mx-auto max-w-[900px] text-center">
            <div className="mb-5 hidden justify-center sm:flex">
              <SectionLabel>Real Transcript</SectionLabel>
            </div>
            <h1 className="h-display mx-auto mb-3 max-w-[900px] text-[1.7rem] font-extrabold text-ink sm:mb-4 sm:text-[2.6rem] lg:text-[3.2rem]">
              Real TikTok Transcript:{" "}
              <span className="text-irislight">Get What&apos;s Actually Said</span>
            </h1>
            <p className="mx-auto mb-4 max-w-[620px] text-[15px] leading-[1.6] text-muted sm:mb-8 sm:text-[17px] sm:leading-[1.7]">
              Paste a TikTok link below to get the words actually spoken, not guessed captions, ready to copy.
            </p>
            <div className="mx-auto max-w-[960px] text-left">
              <TranscribeTool
                compact
                trackLocation="real_transcript"
                placeholder="https://www.tiktok.com/@creator/video/..."
              />
            </div>
          </div>
        </section>

        {/* Breadcrumb */}
        <div className="mx-auto max-w-[720px] px-6 pb-5">
          <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
            <Link href="/" className="text-irislight">
              ReelTranscript
            </Link>
            <span className="mx-1.5">›</span>
            <span>Real TikTok Transcript</span>
          </nav>
        </div>

        <hr className="mx-6 border-none border-t border-linesub" />

        {/* Answer content sits below the tool, per the guide-page pattern. */}
        <section className="px-6 py-16">
          <div className="legal-prose mx-auto max-w-[720px]">
            <h2>What a real transcript is</h2>
            <p>
              A real transcript is the text of what the speaker actually said, built from the
              video&apos;s audio track word by word. It is a different source from the caption text
              TikTok displays on screen: captions are written or generated for viewing, while a
              transcript is produced from the sound itself. When you need to quote a creator,
              verify a claim, or reuse spoken content, the words that matter are the ones that
              were said.
            </p>

            <h2>Why on-screen captions guess wrong</h2>
            <ul>
              <li>Auto-captions are generated for quick viewing, so they drop filler words, merge sentences, or paraphrase casual speech.</li>
              <li>Music, overlapping voices, and noisy audio make caption systems skip lines entirely.</li>
              <li>Creators can edit or replace captions before posting, so displayed text can drift away from the audio.</li>
              <li>Some videos have no captions at all — then the only source for the spoken words is the audio itself.</li>
            </ul>
            <p>
              Reading captions tells you what the video shows; transcribing the audio tells you
              what was said. The tool at the top of this page closes that gap: it takes a public
              video link, pulls the speech, and returns the spoken words as editable text.
            </p>

            <h2>How to copy and use the text</h2>
            <ol>
              <li>
                <strong>Paste the link.</strong> Put the URL of one public TikTok video into the
                tool above.
              </li>
              <li>
                <strong>Read the result.</strong> The spoken words appear in an editable
                transcript box within seconds.
              </li>
              <li>
                <strong>Copy or download.</strong> Select Copy TXT for the clipboard or Download
                .txt to save a file — both free, no account.
              </li>
              <li>
                <strong>Use it.</strong> Paste the text into research notes, AI prompts, quoted
                posts with credit, or drafts for repurposing.
              </li>
            </ol>
            <p>
              Treat the output as a working draft, not a certified record. Skim names, numbers,
              and quotations against the video before you publish them.
            </p>

            <h2>Go further with the same audio</h2>
            <ul>
              <li>
                <strong>Start from the hub:</strong> the{" "}
                <Link href="/tiktok-transcript-generator" className="text-irislight">
                  TikTok transcript generator
                </Link>{" "}
                covers the full link-to-transcript workflow, daily limits, and exports.
              </li>
              <li>
                <strong>Keep the timing:</strong> the{" "}
                <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">
                  TikTok transcript with timestamps
                </Link>{" "}
                guide shows how to review each spoken line beside its source moment.
              </li>
              <li>
                <strong>Read it in English:</strong> the{" "}
                <Link href="/translate-tiktok-video-to-english" className="text-irislight">
                  TikTok to English translation
                </Link>{" "}
                workflow keeps the original words beside the English text.
              </li>
              <li>
                <strong>Need caption files:</strong> the{" "}
                <Link href="/tiktok-subtitle-downloader" className="text-irislight">
                  TikTok subtitle downloader
                </Link>{" "}
                turns the same audio into SRT and VTT caption files.
              </li>
            </ul>

            <h2>Frequently asked questions</h2>
            {FAQ.map((item) => (
              <div key={item.q}>
                <h3>{item.q}</h3>
                <p>{item.a}</p>
              </div>
            ))}

            <p>
              <a href="#transcript-tool">Back to the transcript tool</a>
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
