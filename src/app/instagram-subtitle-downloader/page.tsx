import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";

const path = "/instagram-subtitle-downloader";
const title = "Instagram Subtitle Downloader for Reels | SRT, VTT & TXT";
const description = "Transcribe the speech in a public Reel and compare its first and last cues with the clip. Get TXT free or export timed SRT and VTT with a minute pack or Pro.";

export const metadata: Metadata = {
  title, description, alternates: { canonical: path },
  openGraph: { title, description, url: path },
};

export default function InstagramSubtitles() {
  return (
    <SeoLanding
      h1="Instagram Subtitle Downloader"
      h1Accent="for Reels"
      subhead="Generate captions from speech and check the first and last lines. TXT is free. Timed SRT and VTT exports require a minute pack or Pro."
      placeholder="https://www.instagram.com/reel/…"
      platform="Instagram"
      currentSlug={path}
      defaultViewMode="timestamped"
      relatedHrefs={["/instagram-transcript-generator", "/tiktok-subtitle-downloader"]}
    >
      <h2>Will the subtitles fit your edit?</h2>
      <p>
        Start with the same cut you plan to publish. These captions come from the audio.
        Instagram post descriptions, stickers and words painted onto the video are separate.
        If the link fails, <Link href="/instagram-transcript-not-working">check the share address</Link>.
      </p>
      <ol>
        <li>Play the opening. Compare the first audible word and its start time with the first cue.</li>
        <li>Play the ending. If a 30-second Reel has a final cue ending at 26 seconds, listen to those four seconds for missing speech or an outro.</li>
        <li>Correct names and numbers. Keep one line per cue when editing so the words stay attached to their times.</li>
      </ol>
      <h2>Choose a file for your destination</h2>
      <p>
        <strong>SRT</strong> works in editors that import a subtitle track. Place it at the start of the same cut.
        <strong> VTT</strong> works with a web player that supports WebVTT. Preview both ends after import.
        For a constant offset, adjust the file with the <Link href="/tools/srt-time-shifter">SRT time shifter</Link>.
      </p>
      <p>
        <strong>TXT</strong> keeps the words even when timing is missing or inconsistent.
        You can still edit, copy and download the transcript. Upgrading cannot restore missing timestamps.
        For text alone, use the <Link href="/instagram-transcript-generator">Instagram transcript generator</Link>.
      </p>
    </SeoLanding>
  );
}
