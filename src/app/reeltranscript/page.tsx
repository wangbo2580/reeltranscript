import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { safeJsonLd } from "@/lib/json-ld";
import { PRICE, SITE } from "@/lib/site";

const PATH = "/reeltranscript";

// Every Q&A here is also rendered as visible copy below — structured data must
// never claim content the visitor cannot see.
const FAQ = [
  {
    q: "Does reeltranscript keep timestamps?",
    a: "When the transcription step returns reliable segment times, the result can be read in a timestamped view so each spoken line sits beside its start time. Plain TXT export ignores timing; timed SRT and VTT subtitle exports are available on the minute pack or Pro when timing exists for that clip.",
  },
  {
    q: "How do I export the transcript?",
    a: "Once the result appears, copy it to your clipboard or download it as a .txt file — both are free. Timed subtitle formats (.srt and .vtt) are part of the paid plans and are offered only when the provider actually returns reliable timestamps.",
  },
  {
    q: "Which languages does reeltranscript support?",
    a: "Speech in 30+ languages is detected automatically — you do not pick the language by hand. Heavy background music, overlapping speakers, and strong accents can reduce accuracy, so review names and numbers before publishing.",
  },
  {
    q: "Does reeltranscript translate the transcript?",
    a: "Yes. The dedicated Russian-to-English page transcribes the Russian audio first, then aligns the English translation to the same timestamps so both can be reviewed against the video. Timed bilingual .srt and .vtt exports are part of the paid plans and are offered only when reliable timing exists.",
  },
  {
    q: "Is reeltranscript free to use?",
    a: `Yes. The free tier gives you three transcripts per day, up to five minutes each, with no account and no credit card. A one-time 200-minute pack is ${PRICE.creditPack} for occasional longer work, and Pro is ${PRICE.proMonthly}/month for 300 transcripts, 900 minutes, and clips up to 60 minutes.`,
  },
];

// Three-step tutorial. Every step ends with the two conversion exits required by
// the growth plan: the free transcriber on the main tool page, and the
// Russian-to-English translator page.
const STEPS = [
  {
    name: "Copy the video link",
    text: "Open the TikTok or Instagram Reel, tap Share, and choose Copy link. The link must point to the individual video — a profile or explore page will not work.",
    toolCta: "open the free transcription tool",
    translateCta: "or translate a Russian TikTok to English",
  },
  {
    name: "Paste it and run the transcription",
    text: "Paste the public link into the tool and start — the box at the top of this page is the same free transcriber as the homepage. Speech language is detected automatically across 30+ languages, and the free tier needs no account and no card.",
    toolCta: "start a free transcription on the homepage tool",
    translateCta: "or go straight to the Russian-to-English translator",
  },
  {
    name: "Read, translate, and export",
    text: "Scan the plain-text or timestamped view, then copy or download the transcript as TXT. Need it in English? Translate the result — timed .srt and .vtt subtitle exports come with the minute pack or Pro when the clip has reliable timing.",
    toolCta: "transcribe another video free",
    translateCta: "or translate this transcript from Russian to English",
  },
];

export const metadata: Metadata = {
  title: "reeltranscript — Turn Reels and TikToks Into Text",
  description:
    "reeltranscript is the free guide and tool for turning public Reels and TikToks into text. Paste a link, follow the step-by-step tutorial, and get an editable transcript with translation, timestamps, subtitle exports, and 30+ languages.",
  alternates: { canonical: PATH },
  openGraph: {
    title: "reeltranscript — Turn Reels and TikToks Into Text",
    description:
      "Paste a public Reel or TikTok link and turn its spoken audio into editable text — step-by-step guide and free tool.",
    url: PATH,
  },
  twitter: {
    card: "summary_large_image",
    title: "reeltranscript — Turn Reels and TikToks Into Text",
    description:
      "Paste a public Reel or TikTok link and turn its spoken audio into editable text — step-by-step guide and free tool.",
  },
};

export default function ReelTranscriptGuidePage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "ReelTranscript reeltranscript Guide",
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web",
        url: `${SITE.url}${PATH}`,
        description:
          "Turn public TikTok and Instagram Reel links into editable text transcripts with translation, timestamps, exports, and automatic language detection.",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: [
          "Transcribe public TikTok and Instagram Reel links to text",
          "Translate a transcript, for example Russian TikTok speech into an aligned English transcript",
          "Timestamped reading view when reliable segment times exist",
          "TXT copy and download on the free tier; SRT and VTT on paid plans",
          "Automatic speech-language detection across 30+ languages",
        ],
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
        h1="reeltranscript"
        h1Accent="— Turn a Reel Into Text"
        subhead="Paste a public TikTok or Instagram Reel link and get the spoken words back as editable text — then translate or export them. This guide explains what reeltranscript is and how to use it, step by step."
        placeholder="https://www.tiktok.com/@creator/video/..."
        platform="TikTok or Instagram"
        currentSlug={PATH}
        defaultViewMode="timestamped"
        relatedHrefs={[
          "/translate-tiktok-from-russian",
          "/tiktok-transcript-with-timestamps",
          "/tiktok-script-extractor",
        ]}
      >
        <h2>What is reeltranscript?</h2>
        <p>
          reeltranscript is the tool behind this page: paste a public TikTok or Instagram Reel
          link and it returns the spoken audio as text you can read, search, quote, and reuse.
          People searching the word usually want one of three things from that link — the words
          back as an editable transcript, an English translation when the speech is in another
          language, or subtitle files they can drop into an editor. Audio alone cannot be
          skimmed, quoted, or pasted into a brief, so the tool turns the link into a clean
          transcript, adds a timestamped reading view when the source provides reliable timing,
          aligns an English translation to the same segments, and exports timed .srt and .vtt
          subtitles on the paid plans.
        </p>
        <p>
          It runs in the browser with nothing to install. No account is needed on the free tier,
          and only publicly viewable videos are supported — private, deleted, age-restricted,
          and region-locked media cannot be accessed.
        </p>

        <h2>How to turn a TikTok or Instagram Reel into text</h2>
        <p>
          Three steps take a link to an editable transcript. Each step ends with two direct
          exits: the free transcriber on the main tool page, and the Russian-to-English
          translator for foreign speech.
        </p>
        <ol>
          {STEPS.map((step, i) => (
            <li key={step.name}>
              <strong>
                Step {i + 1} — {step.name}.
              </strong>{" "}
              {step.text}
              <span className="mt-1 block text-[15px]">
                Continue:{" "}
                <Link href="/" className="text-irislight">
                  {step.toolCta}
                </Link>{" "}
                ·{" "}
                <Link href="/translate-tiktok-from-russian" className="text-irislight">
                  {step.translateCta}
                </Link>
              </span>
            </li>
          ))}
        </ol>
        <p>
          The tool box at the top of this page is the same one on the{" "}
          <Link href="/" className="text-irislight">ReelTranscript homepage</Link> — paste a
          link and the free transcription starts immediately.
        </p>

        <h2>Timestamps, translation, and exports</h2>
        <ul>
          <li>
            <strong>Timestamps.</strong> When the transcription returns reliable segment times,
            the timestamped view keeps each spoken line beside its start time. Want the words
            without timing? The{" "}
            <Link href="/tools/remove-timestamps-from-transcript" className="text-irislight">
              timestamp remover
            </Link>{" "}
            strips timecodes from an existing transcript locally.
          </li>
          <li>
            <strong>Translation.</strong> Turn spoken Russian into an aligned English transcript
            on the{" "}
            <Link href="/translate-tiktok-from-russian" className="text-irislight">
              Russian TikTok translator
            </Link>{" "}
            page, or pick another target language on the{" "}
            <Link href="/tiktok-translator" className="text-irislight">
              main translator
            </Link>
            . The source line stays beside the translation so both can be audited against the
            video.
          </li>
          <li>
            <strong>Exports.</strong> Copy or download TXT free on every result. Timed .srt and
            .vtt subtitle files belong to the paid plans; for subtitle-first workflows, continue
            to the{" "}
            <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">
              TikTok transcript with timestamps
            </Link>{" "}
            page.
          </li>
        </ul>

        <h2>Free limits, minute packs, and Pro</h2>
        <p>
          Free covers three transcripts per day, up to five minutes each, as copy-paste-ready
          TXT — no account, no card, and you can copy or download the full result. The upgrade
          point appears only where the free quota runs out: the one-time 200-minute pack (
          {PRICE.creditPack}) covers occasional longer videos and timed .srt/.vtt subtitle
          exports, and Pro ({PRICE.proMonthly}/month) adds 300 transcripts, 900 minutes, videos
          up to 60 minutes, batch audits, and an unlimited Library. You are only ever asked to
          pay after a result exists, never before.
        </p>
        <p>
          Hitting the limit mid-project?{" "}
          <Link href="/#pricing" className="text-irislight">
            Compare the minute pack and Pro
          </Link>{" "}
          before you start the next clip.
        </p>

        <h2>Related tools</h2>
        <ul>
          <li>
            <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">
              TikTok Transcript with Timestamps
            </Link>{" "}
            — read every spoken segment beside its source time.
          </li>
          <li>
            <Link href="/translate-tiktok-from-russian" className="text-irislight">
              Translate Russian TikTok to English
            </Link>{" "}
            — turn Russian speech into an aligned, timestamped English transcript.
          </li>
          <li>
            <Link href="/tiktok-translator" className="text-irislight">
              TikTok Translator
            </Link>{" "}
            — choose any target language and export bilingual subtitles.
          </li>
          <li>
            <Link href="/tiktok-script-extractor" className="text-irislight">
              TikTok Script Extractor
            </Link>{" "}
            — pull the spoken script and review Hook, Problem, Solution, Proof, and CTA against
            the transcript.
          </li>
          <li>
            <Link href="/tools" className="text-irislight">
              Free video &amp; subtitle tools
            </Link>{" "}
            — convert SRT/VTT/TXT, extract audio, repair timing, and more, all in the browser.
          </li>
          <li>
            <Link href="/" className="text-irislight">
              ReelTranscript homepage
            </Link>{" "}
            — the free TikTok transcription tool where every workflow starts.
          </li>
        </ul>

        <h2>Honest limits</h2>
        <p>
          Only publicly viewable videos are supported, and we never ask for platform
          credentials. The source media is fetched to produce the transcript and is not
          retained; transcripts are stored only when a signed-in user explicitly saves them to
          the Library. Transcripts are AI-generated — verify names, numbers, and quotations
          against the video before use.
        </p>

        <h2>Frequently asked questions</h2>
        {FAQ.map((item) => (
          <p key={item.q}>
            <strong>{item.q}</strong> {item.a}
          </p>
        ))}
      </SeoLanding>
    </>
  );
}
