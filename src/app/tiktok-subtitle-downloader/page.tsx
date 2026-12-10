import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { safeJsonLd } from "@/lib/json-ld";

export const metadata: Metadata = {
  title: "TikTok Subtitle Downloader — SRT, VTT, TXT",
  description:
    "Paste a public TikTok URL, create editable timed captions, and download SRT, VTT, or TXT free. No signup for a single subtitle export.",
  alternates: { canonical: "/tiktok-subtitle-downloader" },
  openGraph: {
    title: "TikTok Subtitle Downloader — SRT, VTT, TXT",
    description: "Turn a public TikTok into editable AI-transcribed subtitles and download the file.",
    url: "/tiktok-subtitle-downloader",
  },
};

const FAQ = [
  {
    q: "Can I download TikTok subtitles as SRT or VTT?",
    a: "Yes. Paste a public TikTok URL, review the timed AI transcription, then download one SRT, VTT, or TXT file without signing up.",
  },
  {
    q: "Does this download TikTok's original captions?",
    a: "No. ReelTranscript transcribes the video's public audio and creates new timed captions. It labels the result as AI-transcribed instead of claiming it is the creator's original caption track.",
  },
  {
    q: "Which TikTok links work?",
    a: "Public individual-video URLs work. Private, deleted, age-restricted, region-blocked, photo-only, or silent posts may not return usable subtitles.",
  },
  {
    q: "Is the TikTok subtitle downloader free?",
    a: "The free tier includes up to three short transcriptions per day and single-video SRT or VTT downloads from this page when timestamps are available. Signed-in Free users can save up to 20 Library transcripts; Pro adds longer videos, higher monthly limits, batch projects, and unlimited Library storage.",
  },
];

export default function TikTokSubtitleDownloaderPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "ReelTranscript TikTok Subtitle Downloader",
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web",
        url: "https://reeltranscript.com/tiktok-subtitle-downloader",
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(structuredData) }}
      />
      <SeoLanding
        h1="TikTok Subtitle"
        h1Accent="Downloader"
        subhead="Paste a public TikTok URL, review its timed AI transcription, and download an editable SRT, VTT, or TXT subtitle file."
        placeholder="https://www.tiktok.com/@creator/video/..."
        platform="TikTok"
        currentSlug="/tiktok-subtitle-downloader"
        toolMode="subtitle"
      >
        <h2>Download an editable subtitle file, not just a block of text</h2>
        <p>
          ReelTranscript converts the spoken audio in a public TikTok into timed caption lines.
          Review the timestamps, copy the text, or download a subtitle file for CapCut, Premiere,
          DaVinci Resolve, and other editors.
        </p>

        <h2>AI-transcribed captions, clearly labeled</h2>
        <p>
          This page creates a new transcript from the video audio. It does not claim to retrieve
          the creator&apos;s original TikTok caption track. Music, overlapping speakers, names, and
          product terms can still require manual correction.
        </p>

        <h2>Choose the file your workflow needs</h2>
        <ul>
          <li>SRT for most video editors and subtitle upload tools</li>
          <li>WebVTT for web players and browser-based video workflows</li>
          <li>TXT for scripts, notes, search, and repurposing</li>
        </ul>
        <p>
          If you only need the words themselves, the{" "}
          <Link href="/tiktok-transcript-extractor" className="text-irislight">
            TikTok transcript extractor
          </Link>{" "}
          returns the spoken text from the same public link as plain, editable copy — no timing
          or caption steps in between.
        </p>

        <h2>Keep the subtitle track editable</h2>
        <p>
          Choose SRT for a numbered cue file with timestamps most video editors accept. Choose
          VTT for a WebVTT track used by browser players. If you only need the words for notes or
          a script, choose TXT. Review the result against the audio before publishing, especially
          for names and music-heavy clips. These are new AI captions, not a download of the
          creator&apos;s original caption track.
        </p>

        <h2>Frequently asked questions</h2>
        {FAQ.map((item) => (
          <div key={item.q}>
            <h3>{item.q}</h3>
            <p>{item.a}</p>
          </div>
        ))}
      </SeoLanding>
    </>
  );
}
