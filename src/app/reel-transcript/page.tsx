import type { Metadata } from "next";
import { SeoLanding } from "@/components/sections/SeoLanding";

export const metadata: Metadata = {
  title: "Reel Transcript — Turn Any Reel Into Text Free",
  description:
    "Turn a public short-form reel into editable text. Paste the link, copy the transcript, or export .srt subtitles. 3 free per day, no signup.",
  alternates: { canonical: "/reel-transcript" },
  openGraph: {
    title: "Reel Transcript — Turn Any Reel Into Text Free | ReelTranscript",
    description:
      "Transcribe a public short-form reel into editable text. 3 free per day, no account.",
    url: "/reel-transcript",
  },
};

export default function ReelTranscriptPage() {
  return (
    <SeoLanding
      h1="Turn a Public Reel"
      h1Accent="Into Text"
      subhead="Any vertical short-form reel — Instagram or TikTok — paste the link and get the words as text."
      placeholder="https://www.tiktok.com/@creator/video/..."
      platform="reel"
      currentSlug="/reel-transcript"
    >
      <h2>What a reel transcript gives you</h2>
      <p>
        &ldquo;Reel&rdquo; has become shorthand for vertical short-form video — Instagram Reels,
        TikToks, and the clips that get re-shared everywhere. A reel transcript is simply the
        spoken words written out, so you can scan and work with the content without replaying
        the video.
      </p>
      <p>
        Once a reel is text, it&apos;s reusable: a 30-second hook becomes a tweet, a tutorial
        reel becomes a step-by-step caption, and a series of reels becomes the outline for a
        blog post. That&apos;s the real reason creators transcribe their own content — one reel,
        many formats.
      </p>

      <h2>Why creators repurpose from the transcript</h2>
      <ul>
        <li>The hook in the first 3 seconds is often the best line — lift it for captions</li>
        <li>Turn a talking reel into a carousel by splitting the transcript into slides</li>
        <li>Build a content bank you can search by what you actually said</li>
        <li>Add accessible captions by exporting a timestamped .srt file (Pro)</li>
      </ul>

      <h2>Free, and no account</h2>
      <p>
        3 reel transcripts a day with no signup. Pro lifts that to 300 a month, supports
        videos up to 60 minutes, and unlocks .srt subtitle export for editing. Transcripts are
        AI-generated — review them before publishing.
      </p>
    </SeoLanding>
  );
}
