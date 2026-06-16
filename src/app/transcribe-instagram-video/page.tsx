import type { Metadata } from "next";
import { SeoLanding } from "@/components/sections/SeoLanding";

export const metadata: Metadata = {
  title: "Transcribe Instagram Video to Text — Free",
  description:
    "Transcribe any Instagram video — Reels, feed videos, and Stories — into clean text. Paste the link, AI does the rest in seconds. 3 free per day, no signup.",
  alternates: { canonical: "/transcribe-instagram-video" },
  openGraph: {
    title: "Transcribe Instagram Video to Text — Free | ReelTranscript",
    description:
      "Transcribe Instagram Reels, feed videos, and Stories into text in seconds. 3 free per day, no account.",
    url: "/transcribe-instagram-video",
  },
};

export default function TranscribeInstagramVideoPage() {
  return (
    <SeoLanding
      h1="Transcribe Any Instagram Video to"
      h1Accent="Text"
      subhead="Reels, feed videos, or Stories — paste the link and get the full transcript in about ten seconds."
      placeholder="https://www.instagram.com/reel/..."
      platform="Instagram"
      currentSlug="/transcribe-instagram-video"
    >
      <h2>Every Instagram video format, one workflow</h2>
      <p>
        Instagram packs spoken content into several formats — Reels, in-feed videos, and
        Stories — and none of them give you the words. ReelTranscript transcribes all of them
        the same way: paste the link, and the audio is converted to clean, readable text.
      </p>
      <p>
        This page is about the <strong>act of transcribing</strong> — the practical workflow.
        Drop in the URL, wait a few seconds, and you get a transcript you can copy or download.
        Language is auto-detected, so a Spanish Reel comes back in Spanish and an English one in
        English.
      </p>

      <h2>Step by step</h2>
      <ul>
        <li>Open the Instagram video and copy its share link</li>
        <li>Paste it into the box above and press Transcribe</li>
        <li>Copy the text, or download it as a .txt file (Pro: .srt with timestamps)</li>
      </ul>

      <h2>When this saves you the most time</h2>
      <p>
        Long talking-head Reels and multi-part Stories are the worst to transcribe by hand —
        that&apos;s exactly where a one-click transcript pays off. Creators use it to turn a
        Reel into a caption and a blog draft at once; researchers use it to quote influencers
        accurately without replaying clips.
      </p>
      <p>
        <strong>Free:</strong> 3 per day, no signup. <strong>Pro:</strong> 300/month, no length
        limit, and .srt export for editors.
      </p>
    </SeoLanding>
  );
}
