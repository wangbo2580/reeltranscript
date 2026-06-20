import type { Metadata } from "next";
import { SeoLanding } from "@/components/sections/SeoLanding";

export const metadata: Metadata = {
  title: "Facebook Transcript Generator — Free",
  description:
    "Turn a public Facebook video or Watch clip into editable text. Beta support, 3 free per day, no signup. Export as .txt or .srt.",
  alternates: { canonical: "/facebook" },
  openGraph: {
    title: "Facebook Transcript Generator — Free | ReelTranscript",
    description:
      "Turn a public Facebook video into editable text. Beta support, 3 free per day, no account needed.",
    url: "/facebook",
  },
};

export default function FacebookPage() {
  return (
    <SeoLanding
      h1="Facebook Video to Text —"
      h1Accent="Free Transcript Generator"
      subhead="Paste a public Facebook video or Watch link and turn its spoken audio into text. Beta support, no account required."
      placeholder="https://www.facebook.com/watch/?v=..."
      platform="Facebook"
      currentSlug="/facebook"
    >
      <h2>Transcribe Facebook videos without watching them</h2>
      <p>
        Facebook hides a lot of value inside video — interviews, tutorials, live replays, and
        Watch clips that you can&apos;t easily skim. A transcript turns that wall of video into
        text you can search, quote, and reuse. Paste a public Facebook video URL and
        ReelTranscript extracts the audio and writes out every word.
      </p>
      <p>
        It works with standard Facebook video posts and Facebook Watch links. The video needs
        to be <strong>public</strong> — we can&apos;t reach posts limited to friends or private
        groups, and you should only transcribe content you have the right to use.
      </p>
      <p>
        <strong>Beta note:</strong> Facebook support depends on public-link access and may vary
        by post type, region, or provider availability.
      </p>
      <p>
        <strong>Free to start:</strong> 3 transcripts per day, no account. Pro unlocks 300 per
        month, longer videos, and .srt subtitle files.
      </p>

      <h2>Common uses</h2>
      <ul>
        <li>Pulling quotes from a public interview or panel posted to Facebook</li>
        <li>Turning a Facebook Live replay into searchable notes</li>
        <li>Generating captions for a video you plan to re-share</li>
        <li>Translating the first step of research — get the text, then work with it</li>
      </ul>

      <h2>How accurate is it?</h2>
      <p>
        Accuracy depends on the recording quality, language, accents, background music, and
        overlapping speakers. Always review names, numbers, and quotations before publishing.
      </p>
    </SeoLanding>
  );
}
