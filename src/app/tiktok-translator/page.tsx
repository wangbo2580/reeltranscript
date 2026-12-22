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

// Three-step core workflow, mirrored in the HowTo JSON-LD below.
const STEPS = [
  {
    name: "Paste the public TikTok link",
    text: "Copy the link from the TikTok share menu and paste it into the translator above. Only public videos can be fetched — private, deleted, or region-restricted posts return no audio to translate.",
  },
  {
    name: "Run the transcription and translation",
    text: "The spoken audio is transcribed first, with every segment timestamped. Each timed segment is then translated and placed beside its source line, so nothing drifts out of sync.",
  },
  {
    name: "Copy the text or export subtitles",
    text: "Review and edit any line, copy the transcript as plain text, or download a translated-only SRT or a bilingual SRT that keeps the source line in every cue.",
  },
];

// Real transcript example. Dialogue from Sintel (Blender Foundation / Durian
// team), used under CC BY 3.0; the Spanish translations are ReelTranscript
// output. Line breaks adapted for this example.
const TRANSCRIPT_BEFORE = `1
00:00:01,000 --> 00:00:03,500
This blade has a dark past.

2
00:00:04,000 --> 00:00:07,000
It has shed much innocent blood.`;

const TRANSCRIPT_AFTER = `1
00:00:01,000 --> 00:00:03,500
This blade has a dark past.
Esta espada tiene un pasado oscuro.

2
00:00:04,000 --> 00:00:07,000
It has shed much innocent blood.
Ha derramado mucha sangre inocente.`;

const FAQ = [
  {
    q: "How does this TikTok translator work?",
    a: "Paste a public TikTok URL and the tool transcribes the spoken audio first, with timestamps on every segment, then translates each timed segment and places it beside the source line. You can edit every translated line before you copy or export it.",
  },
  {
    q: "Is the TikTok translator free?",
    a: "Yes. You can run one short-video translation per day free, with no account required.",
  },
  {
    q: "Does the video need TikTok captions?",
    a: "No. As a tiktok audio translator it works from the soundtrack, not TikTok's caption field, so videos published without captions translate fine. The video does need audible speech — silent or music-only posts have nothing to translate.",
  },
  {
    q: "Does it translate text burned into the video?",
    a: "No. It translates spoken audio after transcription. It does not read stickers, burned-in captions, product labels, or other text visible in the video frames, and it does not replace the soundtrack or animate lips.",
  },
  {
    q: "Which languages can I translate into?",
    a: "The source language is detected from the audio automatically, and you can pick from 30+ target languages. English is the most common target, but the same workflow covers any supported pair.",
  },
  {
    q: "What can I export?",
    a: "Copy the transcript as plain text, download a translated-only SRT for a clean target-language track, or download a bilingual SRT that keeps the source line and its translation in every timestamped cue. A bilingual WebVTT is available for web players.",
  },
];

const blockClass =
  "overflow-x-auto whitespace-pre rounded-lg border border-linesub bg-canvas p-3 text-sm";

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
      },
      {
        "@type": "HowTo",
        name: "Translate a TikTok in three steps",
        step: STEPS.map((step, index) => ({
          "@type": "HowToStep",
          position: index + 1,
          name: step.name,
          text: step.text,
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
        <p>
          Quick answer: paste a public TikTok link, the TikTok translator transcribes the spoken
          audio with timestamps, then sets the translation beside every source line — copy the text
          or download a bilingual SRT. The three steps are below.
        </p>

        <p>Working with a Reel? <Link href="/instagram-reel-translator">Check the original and translated lines together</Link>.</p>
        <h2>Translate a TikTok in three steps</h2>
        <ol>
          {STEPS.map((step, index) => (
            <li key={step.name}>
              <strong>
                Step {index + 1} — {step.name}.
              </strong>{" "}
              {step.text}
            </li>
          ))}
        </ol>

        <h2>What gets translated: spoken audio vs burned-in text</h2>
        <p>
          This tool works on the soundtrack. As a tiktok video translator it transcribes what is
          said out loud, then translates that speech line by line — it is built for subtitles, not
          for dubbing, voice cloning, or lip-sync. People who need to tiktok translate video speech
          without replacing the original audio use the bilingual export to review each line against
          the source before publishing.
        </p>
        <p>
          What it does not read: stickers, burned-in captions, product labels, or any other text
          visible in the video frames. If the words you need only exist as pixels, they will not
          appear in the output — the transcript always comes from the audio.
        </p>

        <h2>A real transcript, before and after translation</h2>
        <p>
          Dialogue from <a href="https://durian.blender.org/">Sintel</a> by the Blender Foundation
          and the Durian team. The film&apos;s{" "}
          <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0 license</a> permits
          reuse with attribution; the Spanish translations are ReelTranscript output, and the
          timing and line breaks are adapted for this example.
        </p>
        <h3>Source transcript</h3>
        <pre className={blockClass}>{TRANSCRIPT_BEFORE}</pre>
        <h3>Bilingual SRT after translation</h3>
        <pre className={blockClass}>{TRANSCRIPT_AFTER}</pre>
        <p>
          Every cue keeps its original timecode and its source line, so the translation can be
          checked against the audio moment by moment instead of trusting a detached paragraph.
        </p>

        <h2>Languages and exports</h2>
        <p>
          The source language is detected from the audio, so you do not set it manually. Translate
          TikTok audio into any of 30+ target languages, then take the result in the shape you
          need:
        </p>
        <ul>
          <li>Plain text — copy the transcript or download it as a TXT file</li>
          <li>Translated-only SRT for a clean target-language subtitle track</li>
          <li>Bilingual SRT with the source and translation in every cue</li>
          <li>Bilingual WebVTT for web video players</li>
        </ul>

        <h2>Limits: when a TikTok can&apos;t be translated</h2>
        <ul>
          <li>Private, deleted, or region-restricted posts return no audio to translate</li>
          <li>Silent or music-only videos have no speech, so there is nothing to transcribe</li>
          <li>Videos with burned-in text but no speech produce no translation of that text</li>
          <li>
            Treat the result as a strong draft: slang, overlapping speakers, and music-heavy clips
            deserve a replay against the timestamp before the output is relied on
          </li>
        </ul>

        <h2>Frequently asked questions</h2>
        {FAQ.map((item) => (
          <div key={item.q}>
            <h3>{item.q}</h3>
            <p>{item.a}</p>
          </div>
        ))}

        <p>
          Ready to try it? Paste a public TikTok link into the translator at the top of this page —
          the same engine transcribes the audio, translates each timestamped line, and hands you
          the text or the bilingual SRT in one run.
        </p>

        <p>
          If Russian is your source language, the dedicated page for
          {" "}
          <Link href="/translate-tiktok-from-russian" className="text-irislight">translate tiktok from russian audio</Link>{" "}
          walks through the same workflow with Russian-specific review tips for names, slang, and numbers.
        </p>
      </SeoLanding>
    </>
  );
}
