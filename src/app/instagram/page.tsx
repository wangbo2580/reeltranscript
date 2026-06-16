import type { Metadata } from "next";
import { SeoLanding } from "@/components/sections/SeoLanding";

export const metadata: Metadata = {
  title: "Transcribe Instagram Reels to Text — Free",
  description:
    "Convert any Instagram Reel to a full text transcript in seconds. Paste the URL — AI does the rest. 3 free per day, no signup. Download as .txt or .srt for subtitles.",
  alternates: { canonical: "/instagram" },
  openGraph: {
    title: "Transcribe Instagram Reels to Text — Free | ReelTranscript",
    description:
      "Convert any Instagram Reel to a full text transcript in seconds. 3 free per day, no account needed.",
    url: "/instagram",
  },
};

export default function InstagramPage() {
  return (
    <SeoLanding
      h1="Transcribe Any Instagram Reel to Text —"
      h1Accent="Free"
      subhead="Paste an Instagram Reel link. Get the full text transcript in seconds. No account required. No software to install."
      placeholder="https://www.instagram.com/reel/..."
      platform="Instagram"
      currentSlug="/instagram"
    >
      <h2>Instagram Reel to text, in seconds</h2>
      <p>
        Transcribing an Instagram Reel used to mean replaying the video a dozen times while
        you typed. ReelTranscript changes that: paste the Instagram Reel URL, and you get a
        clean, readable transcript in seconds.
      </p>
      <p>
        Whether you&apos;re repurposing content for a blog post, pulling quotes for your
        caption, or creating accessibility subtitles, the workflow is the same: paste, wait
        10 seconds, copy or download.
      </p>
      <p>
        <strong>Free to start.</strong> 3 Instagram Reel transcriptions per day, no account
        needed. Pro users get 300 per month and .srt subtitle export for video editors.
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
