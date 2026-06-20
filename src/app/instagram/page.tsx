import type { Metadata } from "next";
import { SeoLanding } from "@/components/sections/SeoLanding";

export const metadata: Metadata = {
  title: "Transcribe Instagram Reels to Text — Free",
  description:
    "Convert a public Instagram Reel into editable text. Beta support, 3 free per day, no signup. Download as .txt or export .srt with Pro.",
  alternates: { canonical: "/instagram" },
  openGraph: {
    title: "Transcribe Instagram Reels to Text — Free | ReelTranscript",
    description:
      "Convert a public Instagram Reel into editable text. Beta support, 3 free per day, no account needed.",
    url: "/instagram",
  },
};

export default function InstagramPage() {
  return (
    <SeoLanding
      h1="Transcribe Any Instagram Reel to Text —"
      h1Accent="Free"
      subhead="Paste a public Instagram Reel link and turn its spoken audio into text. Beta support, no account required."
      placeholder="https://www.instagram.com/reel/..."
      platform="Instagram"
      currentSlug="/instagram"
    >
      <h2>Instagram Reel to editable text</h2>
      <p>
        Transcribing an Instagram Reel used to mean replaying the video a dozen times while
        you typed. ReelTranscript changes that: paste the Instagram Reel URL, let it process,
        and work with a clean, readable transcript.
      </p>
      <p>
        Whether you&apos;re repurposing content for a blog post, pulling quotes for your
        caption, or creating accessibility subtitles, the workflow is the same: paste, wait
        for processing, then copy or download.
      </p>
      <p>
        <strong>Free to start.</strong> 3 Instagram Reel transcriptions per day, no account
        needed. Pro users get 300 per month and .srt subtitle export for video editors.
      </p>
      <p>
        <strong>Beta note:</strong> Instagram changes access behavior frequently. Public Reels
        work best; private, expired, restricted, or region-locked links may fail.
      </p>

      <h2>Who uses this</h2>
      <ul>
        <li>Creators repurposing a Reel into a caption and a blog post</li>
        <li>Editors generating subtitle files for accessibility</li>
        <li>Brands monitoring influencer messaging in text form</li>
      </ul>
    </SeoLanding>
  );
}
