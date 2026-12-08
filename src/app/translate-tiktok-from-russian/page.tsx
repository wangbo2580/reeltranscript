import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { safeJsonLd } from "@/lib/json-ld";
import { PUBLIC_FEATURES, SITE } from "@/lib/site";

const PATH = "/translate-tiktok-from-russian";
const FAQ = [
  { q: "How do I translate a Russian TikTok to English?", a: "Paste the public video URL, keep English as the target, and run the translator. The source language is detected from the spoken audio, so verify that the returned source transcript is Russian before relying on the translation." },
  { q: "Does it work when the TikTok has no captions?", a: "It can transcribe reachable public audio before translating, so platform captions are not required. Silent, private, deleted, restricted, or unreachable videos will not produce a usable result." },
  { q: "Can it translate Russian slang and names correctly?", a: "It can produce a useful draft, but transliteration, slang, names, mixed Russian-English speech, and cultural references need manual review against the audio and context." },
  { q: "Can I export Russian and English together?", a: "Yes. The bilingual subtitle export places the Russian source line and English translation in the same timed cue." },
];

export const metadata: Metadata = {
  title: "Translate Russian TikTok to English",
  description: "Translate spoken Russian TikTok audio into an editable English transcript. Compare source and translation by timestamp and export bilingual subtitles.",
  alternates: { canonical: PATH },
  robots: PUBLIC_FEATURES.translator ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: { title: "Translate a Russian TikTok to English", description: "Review Russian source speech beside a timestamped English translation.", url: PATH },
  twitter: { card: "summary_large_image", title: "Translate a Russian TikTok to English", description: "Review Russian source speech beside a timestamped English translation." },
};

export default function TranslateRussianTikTokPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "SoftwareApplication", name: "ReelTranscript Russian TikTok Translator", applicationCategory: "MultimediaApplication", operatingSystem: "Web", url: `${SITE.url}${PATH}`, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
      { "@type": "FAQPage", mainEntity: FAQ.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })) },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <SeoLanding
        h1="Translate TikTok from Russian"
        h1Accent="To English"
        subhead="Create a source-linked Russian transcript and an aligned English translation from the spoken audio in a public TikTok."
        placeholder="https://www.tiktok.com/@creator/video/..."
        platform="TikTok"
        currentSlug={PATH}
        toolMode="translator"
        defaultTargetLanguage="English"
        relatedHrefs={["/translate-tiktok-video-to-english", "/tiktok-translator", "/tiktok-transcript-with-timestamps", "/use-cases/tiktok-transcript-for-research", "/"]}
      >
        <h2>Start with the Russian speech and keep it visible</h2>
        <p>
          A translation is easier to audit when the source line is still attached. ReelTranscript first transcribes the spoken audio, then aligns the English translation to the same segment and timestamp. Reviewers can return to the original moment instead of treating a detached English paragraph as the source.
        </p>

        <h2>What to check in a Russian-to-English draft</h2>
        <ul>
          <li>Names and brand terms that may need transliteration rather than literal translation</li>
          <li>Numbers, prices, dates, and units that carry decision-critical meaning</li>
          <li>Slang, irony, diminutives, and mixed-language phrases whose meaning depends on context</li>
          <li>Music-heavy or overlapping speech where the source transcript itself may be uncertain</li>
        </ul>

        <h2>Use the output for understanding, subtitles, or research</h2>
        <p>
          Copy the English transcript for notes, export bilingual SRT for review, or keep the timestamps when comparing several public videos. Teams researching international creator messaging can combine this page with the <Link href="/use-cases/batch-tiktok-transcription" className="text-irislight">Batch TikTok workflow</Link> while preserving the URL and uncertainty for each source.
        </p>

        <h2>What this page does not do</h2>
        <p>
          It does not translate text burned into video frames, replace the soundtrack, clone the creator&apos;s voice, or certify a legal translation. It also does not claim that a viral Russian song or phrase can be reused commercially. Use rights-cleared material and verify consequential language with a qualified speaker.
        </p>
        <p>
          For any source language, use the <Link href="/translate-tiktok-video-to-english" className="text-irislight">general TikTok-to-English page</Link>. For Spanish, French, German, Japanese, and other targets, use the <Link href="/tiktok-translator" className="text-irislight">main translator</Link> so one broad page remains the owner of the general translator query. New to the product? The <Link href="/reeltranscript" className="text-irislight">ReelTranscript guide</Link> explains what the tool does and walks through the three-step workflow.
        </p>

        <h2>Frequently asked questions</h2>
        {FAQ.map((item) => <div key={item.q}><h3>{item.q}</h3><p>{item.a}</p></div>)}
      </SeoLanding>
    </>
  );
}
