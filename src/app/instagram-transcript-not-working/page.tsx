import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";

const path = "/instagram-transcript-not-working";
const title = "Instagram Transcript Not Working? Check Your Reel Link";
const description = "Check an Instagram link on your device, remove share text, and retry a public Reel or use an audio file you have permission to transcribe.";

export const metadata: Metadata = {
  title, description, alternates: { canonical: path },
  openGraph: { title, description, url: path },
};

export default function InstagramRecovery() {
  return (
    <SeoLanding
      h1="Instagram transcript not working?"
      h1Accent="Check your Reel link"
      subhead="Paste the message you copied from Instagram. Review the cleaned address before you send the Reel for transcription."
      placeholder="Watch this https://www.instagram.com/reel/…"
      platform="Instagram"
      currentSlug={path}
      relatedHrefs={["/instagram-transcript-generator", "/tools/mp3-to-text"]}
    >
      <h2>What did your phone copy?</h2>
      <p>
        A message can include a note, a link and a tracking code. The checker looks for one Reel,
        keeps the original in the box and previews the address without the extra text.
        The preview checks the address format. Only Instagram can tell you if the clip still plays.
      </p>
      <ul>
        <li><strong>/share/</strong> opens another address. Follow it yourself in a browser and copy the final Reel link.</li>
        <li><strong>/p/</strong> can point to a photo or a carousel. Open the individual Reel before copying.</li>
        <li><strong>/stories/</strong> may require a login. Never paste a password, cookie or private access link.</li>
      </ul>
      <h2>When a clean link still fails</h2>
      <p>
        Open the Reel in a private window while signed out. If you can play it and hear speech,
        try the clean link once. If access is restricted, use an
        {" "}<Link href="/tools/mp3-to-text">authorized audio file</Link> or ask the owner for a copy.
        A music-only clip may have no words to transcribe.
      </p>
      <p>
        Compare the last spoken phrase with the end of your transcript before copying it.
        For an editing timeline, see the <Link href="/instagram-subtitle-downloader">Reel subtitle checks</Link>.
      </p>
    </SeoLanding>
  );
}
