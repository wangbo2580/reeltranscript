import type { Metadata } from "next";
import { SeoLanding } from "@/components/sections/SeoLanding";

export const metadata: Metadata = {
  title: "TikTok Script Extractor — Find the Hook, Proof & CTA",
  description:
    "Paste a public TikTok URL to extract the transcript and map its Hook, Problem, Solution, Proof, and CTA. Free to try without signup.",
  alternates: { canonical: "/tiktok-script-extractor" },
  openGraph: {
    title: "TikTok Script Extractor — Find the Hook, Proof & CTA",
    description:
      "Turn a public TikTok into a transcript and evidence-first script structure draft.",
    url: "/tiktok-script-extractor",
  },
};

export default function TikTokScriptExtractorPage() {
  return (
    <SeoLanding
      h1="TikTok Script"
      h1Accent="Extractor"
      subhead="Paste a public TikTok link. Get the exact transcript plus an evidence-first draft of its Hook, Problem, Solution, Proof, and CTA."
      placeholder="https://www.tiktok.com/@creator/video/..."
      platform="TikTok"
      currentSlug="/tiktok-script-extractor"
      toolMode="script-extractor"
      trackLocation="script_extractor"
    >
      <h2>Study the script, not a made-up virality score</h2>
      <p>
        ReelTranscript maps every section back to a line in the transcript. You can see the
        opening hook, the pain being named, the proposed solution, the evidence, and the final
        call to action without trusting a black-box score.
      </p>

      <h2>Built for repeatable short-video research</h2>
      <ul>
        <li>Save useful scripts to a searchable Library only when you choose to</li>
        <li>Compare up to 10 public videos in one Pro batch</li>
        <li>Export Hook, Problem, Solution, Proof, CTA, and transcript as CSV</li>
        <li>Keep the source URL attached so every insight is reviewable</li>
      </ul>

      <h2>Use the draft responsibly</h2>
      <p>
        Structure extraction is a starting point, not a claim that a script caused a video to
        perform. Review the source, adapt the idea in your own voice, and respect the creator&apos;s
        rights instead of copying their words.
      </p>
    </SeoLanding>
  );
}
