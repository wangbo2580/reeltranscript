import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { safeJsonLd } from "@/lib/json-ld";
import { PRICE, PUBLIC_FEATURES, SITE } from "@/lib/site";

const PATH = "/translate-tiktok-from-russian";

// Single source for the visible step-by-step tutorial and the HowTo JSON-LD.
const STEPS = [
  {
    title: "Copy the public video link",
    text: "Open the TikTok video, tap Share, and copy the link to that specific video. Only reachable public videos can be fetched — private, deleted, restricted, or region-locked posts will fail.",
  },
  {
    title: "Paste the URL into the tool above",
    text: "Paste the link into the free translator at the top of this page and keep English selected as the target language.",
  },
  {
    title: "Transcribe the Russian speech",
    text: "The tool transcribes the spoken audio first and detects the source language, so each Russian segment arrives with its own timestamp. Confirm the source transcript reads as Russian before relying on the translation.",
  },
  {
    title: "Review the English draft line by line",
    text: "Check names, brand terms, slang, diminutives, numbers, and mixed Russian-English phrases against the audio, and edit any segment whose literal translation misses the context.",
  },
  {
    title: "Copy the text or export bilingual subtitles",
    text: "Copy the English transcript for notes, or download bilingual SRT or WebVTT so every cue keeps the Russian line, the English translation, and the timestamp together.",
  },
];

const FAQ = [
  { q: "How do I translate a Russian TikTok to English?", a: "Paste the public video URL into the tool, keep English as the target, and run the translator. The source language is detected from the spoken audio, so verify that the returned source transcript is Russian before relying on the translation." },
  { q: "Does it work when the TikTok has no captions?", a: "It transcribes reachable public audio before translating, so platform captions are not required. Silent, private, deleted, restricted, or unreachable videos will not produce a usable result." },
  { q: "Can it translate Russian slang and names correctly?", a: "It produces a useful draft, but transliteration, slang, names, mixed Russian-English speech, and cultural references need manual review against the audio and context." },
  { q: "Can I export Russian and English together?", a: "Yes. The bilingual subtitle export places the Russian source line and the English translation in the same timed cue, as SRT or WebVTT." },
  { q: "Is translating a Russian TikTok free?", a: `The free tier includes three transcriptions per day and one translated video per day, with no account required. For more volume, the one-time minute pack (${PRICE.creditPack}, 200 transcription minutes) includes one translation per credit-funded transcript, and Pro (${PRICE.proMonthlyPerMo}) removes the daily translation limit.` },
];

export const metadata: Metadata = {
  title: "Translate TikTok from Russian to English — Free Online Tool & Guide",
  description:
    "Translate TikTok from Russian to English — transcribe the spoken Russian audio, review the timestamped bilingual transcript, and export bilingual subtitles. Free to start.",
  alternates: { canonical: PATH },
  robots: PUBLIC_FEATURES.translator ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: {
    title: "Translate TikTok from Russian to English",
    description: "A step-by-step guide to transcribing Russian TikTok audio and reviewing a timestamped English translation.",
    url: PATH,
  },
  twitter: {
    card: "summary_large_image",
    title: "Translate TikTok from Russian to English",
    description: "A step-by-step guide to transcribing Russian TikTok audio and reviewing a timestamped English translation.",
  },
};

export default function TranslateRussianTikTokPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "SoftwareApplication", name: "ReelTranscript Russian TikTok Translator", applicationCategory: "MultimediaApplication", operatingSystem: "Web", url: `${SITE.url}${PATH}`, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
      {
        "@type": "HowTo",
        name: "How to translate a TikTok from Russian to English",
        step: STEPS.map((step, index) => ({
          "@type": "HowToStep",
          position: index + 1,
          name: step.title,
          text: step.text,
        })),
      },
      { "@type": "FAQPage", mainEntity: FAQ.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })) },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <SeoLanding
        h1="Translate TikTok from Russian"
        h1Accent="To English"
        subhead="Follow the five-step guide below: paste a public TikTok link, transcribe the spoken Russian audio, and review an aligned, timestamped English translation — free to start."
        placeholder="https://www.tiktok.com/@creator/video/..."
        platform="TikTok"
        currentSlug={PATH}
        toolMode="translator"
        defaultTargetLanguage="English"
        relatedHrefs={["/translate-tiktok-video-to-english", "/tiktok-translator", "/tiktok-transcript-with-timestamps", "/tiktok-script-extractor", "/tools", "/"]}
      >
        <h2>How to translate a Russian TikTok video to English, step by step</h2>
        <p>
          The whole workflow runs in the browser on a public URL — no video download, plug-in, or editing software needed.
        </p>
        <ol>
          {STEPS.map((step) => (
            <li key={step.title}>
              <strong>{step.title}.</strong> {step.text}
            </li>
          ))}
        </ol>
        <p>
          Ready to try it? Paste your link into the <a href="#transcript-tool" className="text-irislight">free Russian TikTok translator above</a> — the free tier needs no account and no card.
        </p>

        <h2>What to check in a Russian-to-English draft</h2>
        <ul>
          <li>Names and brand terms that may need transliteration rather than literal translation</li>
          <li>Numbers, prices, dates, and units that carry decision-critical meaning</li>
          <li>Slang, irony, diminutives, and mixed-language phrases whose meaning depends on context</li>
          <li>Music-heavy or overlapping speech where the source transcript itself may be uncertain</li>
        </ul>

        <h2>Free tier first, pay only for more volume</h2>
        <p>
          Start free: transcription includes three transcripts per day and translation covers one video per day, with no account or card required — enough to test this Russian-to-English workflow end to end.
        </p>
        <p>
          When you need more than the daily allowance there are two paid paths. The <Link href="/#pricing" className="text-irislight">one-time minute pack</Link> ({PRICE.creditPack}, 200 transcription minutes) includes one translation for each credit-funded transcript, and <Link href="/#pricing" className="text-irislight">Pro</Link> ({PRICE.proMonthlyPerMo}) removes the daily translation limit for recurring work. Both paid paths start with a fresh transcription of the source video; an earlier free transcript is not charged retroactively or converted into a paid job.
        </p>

        <h2>Pair the translation with the rest of the toolkit</h2>
        <p>
          Need only the spoken words, without translation? Use the <Link href="/" className="text-irislight">TikTok transcript generator</Link> on the homepage, or open the same video on the <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">timestamped transcript page</Link>. To turn a script into a content outline, the <Link href="/tiktok-script-extractor" className="text-irislight">TikTok Script Extractor</Link> breaks a transcript into Hook, Problem, Solution, Proof, and CTA. All subtitle converters and utilities are listed on the <Link href="/tools" className="text-irislight">tools page</Link>, and for other source or target languages use the <Link href="/tiktok-translator" className="text-irislight">main TikTok Translator</Link> or the <Link href="/translate-tiktok-video-to-english" className="text-irislight">general TikTok-to-English page</Link>.
        </p>

        <h2>Use the output for understanding, subtitles, or research</h2>
        <p>
          Copy the English transcript for notes, export bilingual SRT for review, or keep the timestamps when comparing several public videos. Teams researching international creator messaging can combine this page with the <Link href="/use-cases/batch-tiktok-transcription" className="text-irislight">Batch TikTok workflow</Link> while preserving the URL and uncertainty for each source.
        </p>

        <h2>What this page does not do</h2>
        <p>
          It does not translate text burned into video frames, replace the soundtrack, clone the creator&apos;s voice, or certify a legal translation. It also does not claim that a viral Russian song or phrase can be reused commercially. Use rights-cleared material and verify consequential language with a qualified speaker.
        </p>

        <h2>Frequently asked questions</h2>
        {FAQ.map((item) => <div key={item.q}><h3>{item.q}</h3><p>{item.a}</p></div>)}
      </SeoLanding>
    </>
  );
}
