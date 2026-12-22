import type { Metadata } from "next";
import { TrackedLink } from "@/components/TrackedLink";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { safeJsonLd } from "@/lib/json-ld";
import { PUBLIC_FEATURES, SITE } from "@/lib/site";

// Tutorial page for the Russian-to-English TikTok workflow. This guide is a
// separate asset from the tool page (/translate-tiktok-from-russian): it
// teaches the five-step process and links into the tool four times, but
// renders no interactive form itself. All JSON-LD below is derived from the
// same constants that render the visible content.
const PATH = "/guides/translate-tiktok-from-russian";
const TOOL_PATH = "/translate-tiktok-from-russian";
const TITLE = "Translate TikTok from Russian to English — Free Guide";
const DESCRIPTION =
  "Learn how to translate a TikTok from Russian to English online for free in five steps, with FAQ answers on accuracy, slang, names, and bilingual subtitle exports.";
const H1 = "How to Translate a TikTok from Russian to English";

const STEPS = [
  {
    name: "Copy the public TikTok URL",
    text: "Open the video on TikTok and copy its link from the share menu. Only public videos can be fetched — private, deleted, or region-restricted posts return no audio to translate.",
  },
  {
    name: "Open the Russian → English translator",
    text: "Paste the URL into the translator and keep English as the target language. The spoken source language is detected from the audio, so you do not need to set Russian manually.",
  },
  {
    name: "Run the transcription and translation",
    text: "Start the job. The Russian transcript is produced first, with every segment timestamped, and the English translation is then aligned to the same segments so both stay side by side.",
  },
  {
    name: "Check the Russian transcript, then the English draft",
    text: "Confirm the source transcript matches the audio before judging the translation. Give extra attention to names, numbers, slang, and mixed Russian-English phrases, and compare any uncertain line with its timestamp.",
  },
  {
    name: "Copy the text or export subtitles",
    text: "Copy the English transcript into notes or research files, or download subtitles as a translated-only SRT, a bilingual SRT that keeps the Russian line in every cue, or a WebVTT file.",
  },
];

const FAQ = [
  {
    q: "Is it free to translate a TikTok from Russian to English?",
    a: "Yes. The free tier includes one translated TikTok per day and you can run it without an account. If you translate Russian videos regularly, Pro removes the daily translation limit.",
  },
  {
    q: "What are the steps, in short?",
    a: "Copy the public TikTok URL, paste it into the translator with English as the target, run the transcription and translation, review the English draft against the timestamped Russian transcript, then copy the text or export bilingual subtitles. Each step is detailed in the walkthrough below.",
  },
  {
    q: "Does the TikTok need Russian captions?",
    a: "No. The spoken audio is transcribed first, so TikTok's own captions are not required. The video does need audible speech — silent or music-only posts have nothing to translate.",
  },
  {
    q: "How accurate is the Russian to English translation?",
    a: "Treat the result as a strong draft. Clear solo speech usually translates well, while slang, irony, transliterated names, overlapping speakers, and music-heavy clips need review against the audio before the output is relied on.",
  },
  {
    q: "Can I download the English subtitles?",
    a: "Yes. Export a translated-only SRT, a bilingual SRT that keeps the Russian source line beside every translation, a WebVTT file for web players, or plain text to copy into documents.",
  },
  {
    q: "Does it translate on-screen text or dub the voice?",
    a: "No. The workflow covers spoken audio only. It does not read text in the video frames, and it does not clone voices or replace the original soundtrack.",
  },
];

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  robots: PUBLIC_FEATURES.translator ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: PATH,
  },
};

export default function TranslateTikTokFromRussianGuidePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE.url}/` },
          { "@type": "ListItem", position: 2, name: H1, item: `${SITE.url}${PATH}` },
        ],
      },
      {
        "@type": "HowTo",
        name: H1,
        description: DESCRIPTION,
        step: STEPS.map((step, index) => ({
          "@type": "HowToStep",
          position: index + 1,
          name: step.name,
          text: step.text,
          url: `${SITE.url}${PATH}#step-${index + 1}`,
        })),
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <Header />
      <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{H1}</h1>
        <h2 className="mt-5 text-xl font-semibold">Where is the Russian?</h2>
        <ul className="mt-3 space-y-3 text-body">
          <li><strong>Spoken audio.</strong>{" "}
            <TrackedLink href={TOOL_PATH} className="text-irislight" eventName="russian_guide_tool_open"
              eventProps={{ surface: "russian_guide", workflow_mode: "single" }}>Translate Russian speech to English</TrackedLink>
            {" "}from a public TikTok link. Follow the five steps below to check the timing and meaning.
          </li>
          <li><strong>Existing subtitles.</strong>{" "}
            <Link className="text-irislight" href="/tools/subtitle-converter">Extract the words from SRT or VTT</Link>.
            Keep the original file for timing and translate the extracted text separately.
          </li>
          <li><strong>Written text.</strong> Copy a post description into a text translator.
            For words printed inside the video, pause and type the line first. Audio transcription cannot see it.</li>
        </ul>

        <h2 className="mt-12 text-2xl font-bold">What you need before you start</h2>
        <ul className="mt-3 list-disc space-y-1 pl-6 text-body">
          <li>A public TikTok video with audible Russian speech</li>
          <li>
            The free{" "}
            <Link href={TOOL_PATH} className="text-irislight">
              Russian → English translator
            </Link>{" "}
            — the first translation each day needs no account
          </li>
          <li>A few minutes to check names, slang, and numbers in the English draft</li>
        </ul>

        <h2 className="mt-12 text-2xl font-bold">Translate a Russian TikTok in five steps</h2>
        <ol className="mt-4 space-y-6">
          {STEPS.map((step, index) => (
            <li key={step.name} id={`step-${index + 1}`}>
              <h3 className="text-lg font-semibold">
                Step {index + 1} — {step.name}
              </h3>
              <p className="mt-1 text-body">{step.text}</p>
            </li>
          ))}
        </ol>

        <h2 className="mt-12 text-2xl font-bold">Review the English draft before you use it</h2>
        <p className="mt-3 text-body">
          Every translated line stays aligned to its timestamp, so you can replay the exact moment
          instead of trusting a detached paragraph. Names and brand terms often need transliteration
          instead of a word-for-word swap, numbers and prices deserve a second look because people
          act on them, and slang or mixed Russian-English phrases depend on context. When the source
          transcript itself looks uncertain — usually on music-heavy or overlapping speech — replay
          that moment and run the video through the{" "}
          <Link href={TOOL_PATH} className="text-irislight">
            Russian → English translator
          </Link>
          .
        </p>

        <h2 className="mt-12 text-2xl font-bold">Copy or export the result</h2>
        <p className="mt-3 text-body">
          Copy the English transcript straight into notes, briefs, or research files, or download
          subtitle files: a translated-only SRT for a clean English track, a bilingual SRT that
          keeps each Russian line beside its translation, or a WebVTT file for web players.
        </p>

        <h2 className="mt-12 text-2xl font-bold">Frequently asked questions</h2>
        {FAQ.map((item) => (
          <div key={item.q} className="mt-6">
            <h3 className="text-lg font-semibold">{item.q}</h3>
            <p className="mt-1 text-body">{item.a}</p>
          </div>
        ))}

        <h2 className="mt-12 text-2xl font-bold">Next steps</h2>
        <ul className="mt-3 list-disc space-y-1 pl-6 text-body">
          <li>
            See every spoken segment beside its source time in the{" "}
            <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">
              TikTok transcript with timestamps
            </Link>{" "}
            workflow
          </li>
          <li>
            Turn the English transcript into caption files with the{" "}
            <Link href="/tiktok-subtitle-downloader" className="text-irislight">
              TikTok subtitle downloader
            </Link>
          </li>
          <li>
            Translating a video from another language? The{" "}
            <Link href="/translate-tiktok-video-to-english" className="text-irislight">
              general TikTok-to-English translation page
            </Link>{" "}
            covers any source language
          </li>
        </ul>
      </main>
      <Footer />
    </>
  );
}
