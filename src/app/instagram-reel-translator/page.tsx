import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { TRANSLATION_LANGUAGES } from "@/lib/translation";

const path = "/instagram-reel-translator";
const title = "Instagram Reel Translator for Spoken Audio";
const description = "Review a Reel line by line with the original speech and translation together. Correct names and copy a bilingual quote. Check existing translations locally.";

export const metadata: Metadata = {
  title, description, alternates: { canonical: path },
  openGraph: { title, description, url: path },
};

export default function InstagramReelTranslator() {
  return (
    <SeoLanding
      h1="Instagram Reel" h1Accent="Translator"
      subhead="Start with the spoken words. Automatic translation requires a timed transcript funded by minute credits or a Pro account. You can check your own translation below for free."
      placeholder="https://www.instagram.com/reel/…"
      platform="Instagram" currentSlug={path} defaultViewMode="timestamped"
      relatedHrefs={["/instagram-transcript-generator", "/tiktok-translator"]}
    >
      <h2>Find the line you heard</h2>
      <p>
        Play the Reel around the timestamp and listen for the speaker’s name, numbers and negatives.
        For example, “No salimos de Lima hasta el lunes” means “We don’t leave Lima until Monday.”
        Dropping “no” changes the travel plan. Check both lines before copying the pair.
      </p>
      <p>
        For an eligible timed result, choose a target and select “Translate this result”.
        Correct names on both sides. An edit to the source leaves your translation intact.
        Copy your edits before starting a different clip.
      </p>
      <h2>What if the language or timing is missing?</h2>
      <p>
        Available targets are {TRANSLATION_LANGUAGES.join(", ")}. For other languages, use the local
        comparison with a translation you already have. If timing fails, keep the plain text.
        A new plan cannot recover missing timestamps.
      </p>
      <p>
        Only speech is transcribed. Captions pasted onto the video and stickers need a separate visual check.
        If the link fails, <Link href="/instagram-transcript-not-working">check the Reel address</Link>.
        For original-language cues, use the <Link href="/instagram-subtitle-downloader">Reel subtitle tool</Link>.
      </p>
    </SeoLanding>
  );
}
