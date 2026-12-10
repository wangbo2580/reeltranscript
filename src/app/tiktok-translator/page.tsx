import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { safeJsonLd } from "@/lib/json-ld";
import { PUBLIC_FEATURES } from "@/lib/site";

export const metadata: Metadata = {
  title: "TikTok Translator — Bilingual Subtitles",
  description:
    "Paste a public TikTok URL, translate its spoken audio into editable bilingual segments, and download translated or bilingual SRT subtitles.",
  alternates: { canonical: "/tiktok-translator" },
  robots: PUBLIC_FEATURES.translator
    ? { index: true, follow: true }
    : { index: false, follow: false },
  openGraph: {
    title: "TikTok Translator — Bilingual Subtitles",
    description: "Translate a public TikTok into editable, timestamp-aligned bilingual subtitles.",
    url: "/tiktok-translator",
  },
};

const FAQ = [
  {
    q: "How does the TikTok translator work?",
    a: "Paste a public TikTok URL, choose the target language, and ReelTranscript first transcribes the audio before translating each timed segment. You can edit every translated line before export.",
  },
  {
    q: "Can I download bilingual TikTok subtitles?",
    a: "Yes. Download a translated-only SRT, a source-plus-translation bilingual SRT, or a bilingual WebVTT file.",
  },
  {
    q: "Is TikTok translation free?",
    a: "The free tier includes one short-video translation per day. Pro removes the daily translation limit while keeping the existing monthly transcript and minute allowances.",
  },
  {
    q: "Does it translate text shown inside the video?",
    a: "No. This tool translates spoken audio after transcription. It does not read stickers, burned-in captions, product labels, or other text visible in the video frames.",
  },
];

export default function TikTokTranslatorPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "ReelTranscript TikTok Translator",
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web",
        url: "https://reeltranscript.com/tiktok-translator",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQ.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(structuredData) }}
      />
      <SeoLanding
        h1="TikTok"
        h1Accent="Translator"
        subhead="Turn a public TikTok into an editable, timestamp-aligned bilingual transcript and download translated subtitles."
        placeholder="https://www.tiktok.com/@creator/video/..."
        platform="TikTok"
        currentSlug="/tiktok-translator"
        toolMode="translator"
      >
        <h2>Translate the spoken message without losing the source</h2>
        <p>
          ReelTranscript keeps each translated line beside the original transcript and timestamp.
          That makes slang, product names, claims, and calls to action easier to review before the
          subtitles are shared or published.
        </p>

        <h2>Built for subtitles, not dubbing or lip-sync</h2>
        <p>
          This focused workflow translates spoken audio into text. It does not clone voices,
          replace the soundtrack, animate lips, or translate text burned into the video frames.
          The narrower scope keeps the result editable and source-linked.
        </p>

        <h2>Export the version you need</h2>
        <ul>
          <li>Translated-only SRT for a clean target-language subtitle track</li>
          <li>Bilingual SRT with the source and translation in every cue</li>
          <li>Bilingual WebVTT for web video players</li>
        </ul>

        <h2>What is ReelTranscript?</h2>
        <p>
          ReelTranscript turns a public TikTok or Reels link into editable text, translates the spoken audio, and exports subtitle files. If you only need the spoken words without translation, the free <Link href="/tiktok-transcript-extractor" className="text-irislight">tiktok transcript extractor</Link> returns clean, editable text from the same public link. Read the <Link href="/reeltranscript" className="text-irislight">ReelTranscript guide</Link> for the full three-step walkthrough.
        </p>

        <h2>Frequently asked questions</h2>
        {FAQ.map((item) => (
          <div key={item.q}>
            <h3>{item.q}</h3>
            <p>{item.a}</p>
          </div>
        ))}
      </SeoLanding>
    </>
  );
}
