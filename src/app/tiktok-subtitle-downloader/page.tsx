import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { safeJsonLd } from "@/lib/json-ld";

export const metadata: Metadata = {
  title: "Free TikTok Subtitle Downloader — Save Captions as Text",
  description:
    "Get a public TikTok's subtitles as text you can copy or save. Free to start, no account needed — paste the link and grab the captions.",
  alternates: { canonical: "/tiktok-subtitle-downloader" },
  openGraph: {
    title: "Free TikTok Subtitle Downloader — Save Captions as Text",
    description:
      "Get a public TikTok's subtitles as text you can copy or save. Free to start, no account needed — paste the link and grab the captions.",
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
  {
    q: "How many TikTok subtitle downloads can I do for free?",
    a: "Three free transcriptions per day, each on videos up to five minutes long. TXT downloads of those results are unlimited — the daily quota applies to generating the subtitles, not to saving the text.",
  },
  {
    q: "Do I need an account to download TikTok subtitles for free?",
    a: "No. Paste a public TikTok video link and download the TXT file without signing up. An account is only needed if you buy Pro or minute credits for timestamped SRT and VTT files.",
  },
  {
    q: "When would a free TikTok subtitle download ever cost money?",
    a: "Only when you need timing. TXT stays free on every result; SRT and VTT exports carry per-caption timestamps and unlock with Pro ($8/month or $59/year) or a transcription paid for with minute credits.",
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
        <p>
          Editing a Reel instead? Use the <Link href="/instagram-subtitle-downloader">Instagram subtitle downloader</Link>
          {" "}to check timing and export options for Reels.
        </p>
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

        <h2>Is the TikTok subtitle download really free?</h2>
        <p>
          Yes — the free tiktok subtitle download is the default experience on this page, not a
          trial. Transcribing a public TikTok video costs nothing and needs no account: paste the
          link above, select Create Subtitles, and download the TXT file. The free tier follows the
          site&apos;s standing quota — three free transcriptions per day, each covering videos up to
          five minutes — and the allowance resets daily. There is no watermark, no per-download
          charge, and no credit card required.
        </p>

        <h2>What free and paid each get you</h2>
        <ul>
          <li>
            <strong>Free, every result:</strong> a clean TXT download of the spoken words, with no
            signup and no watermark, on any public video up to five minutes long.
          </li>
          <li>
            <strong>Free, daily allowance:</strong> three free transcriptions per day. When the
            allowance is used up, it returns the next day — you are never billed silently.
          </li>
          <li>
            <strong>Paid, timestamped files:</strong> SRT and VTT downloads carry per-caption
            timing and unlock with Pro — $8/month or $59/year — or with a transcription paid for
            using minute credits (a 200-minute pack is $4.99).
          </li>
          <li>
            <strong>Paid, longer and repeated work:</strong> Pro handles source files up to 60
            minutes, a batch workspace for up to 10 URLs at once, and an unlimited saved transcript
            library, within the monthly Pro allowance of 300 transcripts or 900 transcription
            minutes, whichever is reached first.
          </li>
        </ul>
        <p>
          If you only need readable text to quote or edit, the free tier already covers it. Pay
          only when you need captions timed against the video or you are processing videos at a
          volume the daily free quota cannot carry.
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
