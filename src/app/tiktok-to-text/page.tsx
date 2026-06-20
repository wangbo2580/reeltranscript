import type { Metadata } from "next";
import { SeoLanding } from "@/components/sections/SeoLanding";

export const metadata: Metadata = {
  title: "TikTok to Text Converter — Free Transcript",
  description:
    "Turn a public TikTok video into editable text. Paste the URL and let AI transcribe the audio. 3 free per day, no signup.",
  alternates: { canonical: "/tiktok-to-text" },
  openGraph: {
    title: "TikTok to Text Converter — Free Transcript | ReelTranscript",
    description:
      "Turn a public TikTok video into editable text. 3 free daily, no signup.",
    url: "/tiktok-to-text",
  },
};

export default function TikTokToTextPage() {
  return (
    <SeoLanding
      h1="Convert Any TikTok Video"
      h1Accent="to Text"
      subhead="Paste a public TikTok URL and turn its spoken audio into editable text. Free — 3 per day, no account required."
      placeholder="https://www.tiktok.com/@creator/video/..."
      platform="TikTok"
      currentSlug="/tiktok-to-text"
    >
      <h2>Get the text from any TikTok video</h2>
      <p>
        Want the text from a TikTok video? Paste the link here. ReelTranscript converts the
        audio to a clean text transcript automatically — no rewatching, no manual typing.
      </p>
      <p>
        Creators use it to repurpose TikTok scripts into captions, threads, and blog posts.
        Editors use it to get .srt subtitle files for captions. Researchers use it to quote
        TikTok content accurately.
      </p>
      <p>
        <strong>Start free.</strong> 3 transcripts per day, no account needed. Pro unlocks 300
        per month for videos up to 60 minutes, with .srt export.
      </p>

      <h2>Common uses</h2>
      <ul>
        <li>Repurpose a TikTok script into a caption or LinkedIn post</li>
        <li>Download an .srt subtitle file for your next upload</li>
        <li>Quote a creator accurately with a word-for-word transcript</li>
      </ul>
    </SeoLanding>
  );
}
