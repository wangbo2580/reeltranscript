import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { safeJsonLd } from "@/lib/json-ld";
import { PUBLIC_FEATURES, SITE } from "@/lib/site";

const PATH = "/translate-tiktok-video-to-english";
const FAQ = [
  { q: "Can I translate spoken TikTok audio to English?", a: "Yes. Paste a reachable public TikTok URL. ReelTranscript transcribes the spoken audio, detects its language, and translates each timed segment into English." },
  { q: "Does the result include the original language?", a: "Yes. The bilingual view keeps the source transcript beside the English translation and preserves the timestamp for each segment." },
  { q: "Can I download English TikTok subtitles?", a: "Yes. After translation, download translated-only or bilingual SRT and WebVTT files. Review names, slang, numbers, and claims before publishing." },
  { q: "Will this dub the TikTok or change the speaker's voice?", a: "No. This page creates editable English text and subtitle files. It does not replace audio, clone a voice, or generate lip-synced video." },
  { q: "What if I reach the free translation limit?", a: "Free translation covers one short video per day. A one-time 200-minute pack includes one translation per credit-funded transcript; Pro is for recurring work. A video first transcribed under the free allowance must be transcribed again using paid minutes before its included translation is available." },
];

export const metadata: Metadata = {
  title: "Translate TikTok Video to English — Free",
  description: "Paste a public TikTok URL and translate its spoken audio to English. Review source and English text with timestamps, then export bilingual subtitles.",
  alternates: { canonical: PATH },
  robots: PUBLIC_FEATURES.translator ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: { title: "Translate TikTok Video to English", description: "Create a timestamped English transcript and bilingual subtitles from a public TikTok.", url: PATH },
  twitter: { card: "summary_large_image", title: "Translate TikTok Video to English", description: "Create a timestamped English transcript and bilingual subtitles from a public TikTok." },
};

export default function TranslateTikTokToEnglishPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "SoftwareApplication", name: "ReelTranscript TikTok to English Translator", applicationCategory: "MultimediaApplication", operatingSystem: "Web", url: `${SITE.url}${PATH}`, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
      { "@type": "FAQPage", mainEntity: FAQ.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })) },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <SeoLanding
        h1="Translate TikTok Video"
        h1Accent="To English"
        subhead="Paste a public TikTok link, turn the spoken audio into an English transcript, and keep the original text and timestamps beside the translation."
        placeholder="https://www.tiktok.com/@creator/video/..."
        platform="TikTok"
        currentSlug={PATH}
        toolMode="translator"
        defaultTargetLanguage="English"
        relatedHrefs={["/tiktok-translator", "/translate-tiktok-from-russian", "/tiktok-transcript-with-timestamps", "/tiktok-subtitle-downloader", "/"]}
      >
        <h2>Translate the speech, not only the caption</h2>
        <p>
          TikTok&apos;s visible caption, description, and spoken audio are different sources. This workflow starts with the public video audio, creates a timed transcript, and then translates each segment into English. That makes it useful when the post caption is short, the creator did not publish subtitles, or you need the complete spoken message for review.
        </p>

        <h2>What the English result contains</h2>
        <ul>
          <li>The detected source-language transcript for each spoken segment</li>
          <li>An editable English translation aligned to the same timestamp</li>
          <li>Translated-only or bilingual SRT and WebVTT subtitle exports</li>
          <li>The original public URL so reviewers can return to uncertain moments</li>
        </ul>

        <h2>A practical review workflow</h2>
        <ol>
          <li>Paste the individual public TikTok video URL and leave English selected.</li>
          <li>Compare names, numbers, product terms, and slang against the source audio.</li>
          <li>Edit any line whose literal translation misses the surrounding context.</li>
          <li>Copy the English text or export bilingual subtitles for an editor or reviewer.</li>
        </ol>
        <p>
          If you only need the source-language words, use the <Link href="/" className="text-irislight">TikTok transcript generator</Link>. For another target language, use the broader <Link href="/tiktok-translator" className="text-irislight">TikTok Translator</Link> instead of creating a separate near-duplicate workflow. When the reviewed lines are destined for a video editor, the <Link href="/tiktok-subtitle-downloader" className="text-irislight">tiktok subtitle download</Link> exports them as timed SRT or VTT caption files. If the source video is specifically Russian speech, the page on how to <Link href="/translate-tiktok-from-russian" className="text-irislight">translate tiktok from russian audio</Link> covers that language pair in detail.
        </p>

        <h2>Choosing between a one-time translation and ongoing work</h2>
        <p>
          The free workflow translates one short video per day. If you need occasional longer or additional videos, the <Link href="/#pricing" className="text-irislight">one-time minute pack</Link> pays for transcription minutes and includes one translation for each transcript made with those credits. Pro is the recurring option for larger allowances and batch research. Both paid paths start with a fresh transcription of the source video; an earlier free transcript is not charged retroactively or converted into a paid job.
        </p>

        <h2>English subtitles are a draft, not certified translation</h2>
        <p>
          Automatic transcription and machine translation can both introduce errors. Fast speech, dialect, music, overlapping voices, creator slang, and names are common failure points. Verify important quotations and regulated, financial, medical, or legal claims with a qualified reviewer before publishing or making a decision.
        </p>

        <h2>Frequently asked questions</h2>
        {FAQ.map((item) => <div key={item.q}><h3>{item.q}</h3><p>{item.a}</p></div>)}
      </SeoLanding>
    </>
  );
}
