import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { safeJsonLd } from "@/lib/json-ld";

export const metadata: Metadata = {
  title: "TikTok Subtitle Downloader — Free TXT, SRT/VTT with Pro",
  description:
    "Paste a public TikTok URL to create editable timed captions. The plain-text TXT download is free without signup; timed SRT and VTT exports unlock with Pro or minute credits.",
  alternates: { canonical: "/tiktok-subtitle-downloader" },
  openGraph: {
    title: "TikTok Subtitle Downloader — Free TXT, SRT/VTT with Pro",
    description:
      "Download TikTok subtitles free as plain-text TXT, no signup. Timed SRT and VTT caption exports unlock with Pro or minute credits.",
    url: "/tiktok-subtitle-downloader",
  },
};

const FAQ = [
  {
    q: "Which TikTok links work?",
    a: "Use a link to one public TikTok video, not a profile or playlist. Private, deleted, age-restricted, or region-blocked videos may be inaccessible. Photo-only posts and videos without speech may not produce usable subtitles.",
  },
  {
    q: "What should I check before publishing the subtitles?",
    a: "Replay the video and check names, numbers, and unfamiliar terms against the audio. Listen closely where music or overlapping voices might hide words, and make sure each caption appears when the speaker says it.",
  },
  {
    q: "Which subtitle formats are free to download?",
    a: "TXT is free on every result and needs no signup. Timed SRT and VTT files require timestamps in the transcription and unlock with Pro or a transcription paid for with minute credits.",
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
      <style>{`#sub-video-url { scroll-margin-top: 8rem; }`}</style>
      <SeoLanding
        h1="TikTok Subtitle"
        h1Accent="Downloader"
        subhead="ReelTranscript generates new subtitles from the speech in your video rather than downloading TikTok’s original caption track."
        placeholder="https://www.tiktok.com/@creator/video/..."
        platform="TikTok"
        currentSlug="/tiktok-subtitle-downloader"
        toolMode="subtitle"
      >
        <h2>How to download TikTok subtitles</h2>
        <ol>
          <li>
            <strong>Submit a video link.</strong> Paste the URL of one public TikTok video above
            and select Create Subtitles.
          </li>
          <li>
            <strong>Check the timing.</strong> When timestamps are available, open the Timestamped
            view and compare each line with the speech in the original video.
          </li>
          <li>
            <strong>Download your file.</strong> TXT downloads are free. SRT and VTT exports
            require timestamps and are included with Pro or a transcription paid for with minute credits.
          </li>
        </ol>

        <h2>Which subtitle format should I download?</h2>

        <h3>SRT for video editing</h3>
        <p>
          Import <code>tiktok-subtitles.srt</code> into a video editor such as Premiere Pro or
          DaVinci Resolve. Each caption is numbered and has a start and end time, with a comma
          separating seconds from milliseconds.
        </p>

        <h3>VTT for web players</h3>
        <p>
          Use <code>tiktok-subtitles.vtt</code> as a caption track for a browser-based video
          player. The file starts with <code>WEBVTT</code> and uses a period before milliseconds.
        </p>

        <h3>TXT for scripts and notes</h3>
        <p>
          Open <code>transcript.txt</code> to read or edit the spoken words without cue numbers
          or timestamps. For a text-only workflow, you can also use the{" "}
          <Link href="/tiktok-transcript-extractor" className="text-irislight">
            TikTok transcript extractor
          </Link>.
        </p>

        <h2>Need plain text instead of caption files?</h2>
        <p>
          If the goal is reading or quoting the words rather than timing captions against the
          video, the{" "}
          <Link href="/tiktok-transcript-generator" className="text-irislight">
            TikTok transcript generator
          </Link>{" "}
          turns the same public link into editable transcript text, and the{" "}
          <Link href="/tiktok-video-to-text-converter" className="text-irislight">
            TikTok video-to-text converter
          </Link>{" "}
          covers the same job from a video-to-text angle — both free, with TXT copy and download.
        </p>

        <h2>Frequently asked questions</h2>
        {FAQ.map((item) => (
          <div key={item.q}>
            <h3>{item.q}</h3>
            <p>{item.a}</p>
          </div>
        ))}

        <p>
          <a href="#sub-video-url">Back to the TikTok video URL input</a>
        </p>
      </SeoLanding>
    </>
  );
}
