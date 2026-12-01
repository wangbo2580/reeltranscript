import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { safeJsonLd } from "@/lib/json-ld";
import { SITE } from "@/lib/site";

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
    q: "Is reeltranscript free to use?",
    a: "Yes. The free tier gives you three transcripts per day, up to five minutes each, with no account and no credit card. A one-time 200-minute pack is $4.99 for occasional longer work, and Pro is $8/month for 300 transcripts, 900 minutes, and clips up to 60 minutes.",
  },
];

const STEPS = [
  {
    name: "Copy the video link",
    text: "Open the TikTok or Instagram Reel, tap Share, and choose Copy link. The link must point to the individual video — a profile or explore page will not work.",
  },
  {
    name: "Paste it into the tool above",
    text: "Paste the public link into the box at the top of this page and start the transcription. Language is detected automatically.",
  },
  {
    name: "Read and switch views",
    text: "Scan the transcript as plain text, or switch to the timestamped view when segment times are available to jump back to exact moments.",
  },
  {
    name: "Copy or download the text",
    text: "Copy the result or download it as a .txt file. Signed-in users can also save it to the Library so it does not have to be transcribed again.",
  },
];

export const metadata: Metadata = {
  title: "reeltranscript — Turn Reels and TikToks Into Text",
  description:
    "reeltranscript is the free guide and tool for turning public Reels and TikToks into text. Paste a link, follow the step-by-step tutorial, and get an editable transcript with timestamps, exports, and 30+ languages.",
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
          "Turn public TikTok and Instagram Reel links into editable text transcripts with timestamps, exports, and automatic language detection.",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: [
          "Transcribe public TikTok and Instagram Reel links to text",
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
        subhead="Paste a public TikTok or Instagram Reel link and get the spoken words back as editable text. This guide explains what reeltranscript is and how to use it, step by step."
        placeholder="https://www.tiktok.com/@creator/video/..."
        platform="TikTok or Instagram"
        currentSlug={PATH}
        defaultViewMode="timestamped"
        relatedHrefs={["/tiktok-transcript-with-timestamps", "/tiktok-script-extractor"]}
      >
        <h2>What is reeltranscript?</h2>
        <p>
          People searching for reeltranscript want one thing: the spoken words of a short video —
          a TikTok, an Instagram Reel — as text they can read, search, quote, and reuse. That text
          normally only exists as audio, which makes it impossible to skim, translate, or paste
          into a brief. ReelTranscript takes a public video link and returns the speech as a clean,
          editable transcript, with a timestamped view when the source provides reliable timing.
        </p>
        <p>
          It runs in the browser with nothing to install. No account is needed on the free tier,
          and only publicly viewable videos are supported — private, deleted, age-restricted, and
          region-locked media cannot be accessed.
        </p>

        <h2>How to turn a TikTok or Instagram Reel into text</h2>
        <ol>
          {STEPS.map((step) => (
            <li key={step.name}>
              <strong>{step.name}.</strong> {step.text}
            </li>
          ))}
        </ol>
        <p>
          The tool box at the top of this page is the same one on the homepage — paste a link and
          the transcription starts immediately.
        </p>

        <h2>Timestamps, exports, and languages</h2>
        <ul>
          <li>
            <strong>Timestamps.</strong> When the transcription returns reliable segment times, the
            timestamped view keeps each spoken line beside its start time. Want the words without
            timing? The <Link href="/tools/remove-timestamps-from-transcript" className="text-irislight">timestamp remover</Link> strips
            timecodes from an existing transcript locally.
          </li>
          <li>
            <strong>Exports.</strong> Copy or download TXT free on every result. Timed .srt and
            .vtt subtitle files belong to the paid plans; for subtitle-first workflows, continue to
            the <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">TikTok transcript with timestamps</Link> page.
          </li>
          <li>
            <strong>Languages.</strong> Speech in 30+ languages is detected automatically. Expect
            the usual machine-transcription limits on proper nouns, slang, and strong accents —
            read the result before you publish it.
          </li>
        </ul>

        <h2>Free limits, minute packs, and Pro</h2>
        <p>
          Free covers three transcripts per day, up to five minutes each, as copy-paste-ready TXT —
          no account, no card. When a result is ready, you can copy or download it in full; if you
          need longer clips, timed subtitle exports, or batch work, the one-time 200-minute pack
          ($4.99) covers occasional single videos, and Pro ($8/month) adds 300 transcripts, 900
          minutes, videos up to 60 minutes, batch audits, and an unlimited Library. You are only
          ever asked to pay after a result exists, never before.
        </p>

        <h2>Related tools</h2>
        <ul>
          <li>
            <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">TikTok Transcript with Timestamps</Link> — read every
            spoken segment beside its source time.
          </li>
          <li>
            <Link href="/tiktok-script-extractor" className="text-irislight">TikTok Script Extractor</Link> — pull the spoken script and review
            Hook, Problem, Solution, Proof, and CTA against the transcript.
          </li>
          <li>
            <Link href="/tools" className="text-irislight">Free video &amp; subtitle tools</Link> — convert SRT/VTT/TXT, extract audio,
            repair timing, and more, all in the browser.
          </li>
          <li>
            <Link href="/" className="text-irislight">ReelTranscript homepage</Link> — the TikTok transcript generator where every workflow
            starts.
          </li>
        </ul>

        <h2>Honest limits</h2>
        <p>
          Only publicly viewable videos are supported, and we never ask for platform credentials.
          The source media is fetched to produce the transcript and is not retained; transcripts
          are stored only when a signed-in user explicitly saves them to the Library. Transcripts
          are AI-generated — verify names, numbers, and quotations against the video before use.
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
