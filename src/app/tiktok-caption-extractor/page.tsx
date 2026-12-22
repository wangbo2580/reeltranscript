import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";

const path = "/tiktok-caption-extractor";
const title = "TikTok Caption Extractor for Text & Speech";
const description = "Paste a post description and transcribe a public TikTok. Compare the caption with what was said, edit each version and copy them separately.";

export const metadata: Metadata = {
  title, description, alternates: { canonical: path },
  openGraph: { title, description, url: path },
};

export default function TikTokCaptionExtractor() {
  return (
    <SeoLanding
      h1="TikTok Caption" h1Accent="Extractor"
      subhead="Use the link for spoken words. Paste the creator’s description separately to compare both versions. Text printed on the video needs a manual check."
      placeholder="https://www.tiktok.com/@creator/video/…"
      platform="TikTok" currentSlug={path}
      relatedHrefs={["/tiktok-subtitle-downloader", "/tiktok-translator"]}
    >
      <h2>Which caption do you need?</h2>
      <p>
        Imagine a cooking clip. The post says “Dinner in ten minutes #pasta”, the cook says
        “Boil for eight minutes” and the screen flashes “Serves two”. Each belongs in a different place.
      </p>
      <ul>
        <li><strong>Post description.</strong> Paste it into the left field to keep the creator’s hashtags and mentions. The link alone cannot fill this field.</li>
        <li><strong>Spoken words.</strong> Run the link above, then load the transcript into the speech field. Replay the clip before quoting a number or a name.</li>
        <li><strong>On-screen text.</strong> Pause and read the frame. Keep visual notes separate from direct quotes. This tool does not read pixels.</li>
      </ul>
      <h2>Take the right text into your edit</h2>
      <p>
        Copy each field separately. The comparison stays in this tab until you leave or reload.
        For script structure, try the <Link href="/tiktok-script-extractor">script extractor</Link>.
        For timed cues, use the <Link href="/tiktok-subtitle-downloader">subtitle downloader</Link>.
      </p>
    </SeoLanding>
  );
}
