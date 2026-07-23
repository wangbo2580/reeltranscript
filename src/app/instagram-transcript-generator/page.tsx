import type { Metadata } from "next";
import { SeoLanding } from "@/components/sections/SeoLanding";

export const metadata: Metadata = {
  title: "Instagram Reel Transcript Generator — Reels to Text",
  description:
    "Convert a public Instagram Reel into editable text and a reviewable script structure draft. Beta support, free to try without signup.",
  alternates: { canonical: "/instagram-transcript-generator" },
  // Beta: kept out of the index (and the sitemap) until the Instagram resolver
  // passes the real-URL success-rate gate. Still followable for internal links.
  robots: { index: false, follow: true },
  openGraph: {
    title: "Instagram Reel Transcript Generator — Reels to Text",
    description: "Paste a public Reel link and turn its spoken audio into text.",
    url: "/instagram-transcript-generator",
  },
};

export default function InstagramTranscriptGeneratorPage() {
  return (
    <SeoLanding
      h1="Instagram Reel"
      h1Accent="Transcript Generator"
      subhead="Paste a public Instagram Reel link and turn its spoken audio into searchable text. Beta support — public Reels work best."
      placeholder="https://www.instagram.com/reel/..."
      platform="Instagram Beta"
      currentSlug="/instagram-transcript-generator"
    >
      <h2>From Reel link to reviewable script</h2>
      <p>
        Get the spoken words, review the Hook and CTA, then copy the text or save it to your
        Library. Source media is processed temporarily and is not kept.
      </p>
      <h2>What works during beta</h2>
      <ul>
        <li>Public Instagram Reel links</li>
        <li>Clean spoken audio without heavy overlapping music</li>
        <li>TXT output, with SRT available only when reliable timestamps are returned</li>
      </ul>
      <p>
        Private, expired, restricted, and region-locked Reels cannot be accessed. If a link
        fails, the error message will tell you whether the source or transcription step failed.
      </p>
    </SeoLanding>
  );
}
