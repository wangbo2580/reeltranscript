import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { safeJsonLd } from "@/lib/json-ld";
import { SITE } from "@/lib/site";

// Guide page for the "real transcript" query. This page teaches a different
// job from the tool pages and the blog tutorials: not which tool to pick and
// not how to recover a failed run, but how to confirm a TikTok transcript is
// REAL — faithful to the audio — and COMPLETE — with no missing lines. It
// links into the generator tool three times but renders no interactive form
// itself, matching the structure of the other guide page in this directory.
const PATH = "/guides/real-tiktok-transcript";
const TOOL_PATH = "/tiktok-transcript-generator";
const TITLE = "Real TikTok Transcript — Get the Complete, Accurate Text";
const DESCRIPTION =
  "How to get a real transcript of a TikTok video: a free four-step workflow, plus two checks that confirm the text is faithful to the audio and nothing is missing.";
const H1 = "How to Get a Real TikTok Transcript";

const STEPS = [
  {
    name: "Copy the public TikTok URL",
    text: "Open the video and copy its link from the share menu. Only public videos resolve — private, deleted, and region-restricted posts cannot be reached by any link-based tool, and a real transcript never invents text for a link it could not fetch.",
  },
  {
    name: "Paste it into the transcript generator",
    text: "Open the free online TikTok transcript generator, paste the link, and start the job. The spoken language is detected from the audio, so the transcript comes back in the language actually spoken rather than a translation.",
  },
  {
    name: "Check completeness against the video",
    text: "Play the video once at normal speed and count the topic turns — every change of speaker or subject should have a matching line in the transcript. When segment timing is returned, use the timestamps: gaps longer than a couple of seconds between cues usually mean speech was dropped, most often under loud music.",
  },
  {
    name: "Check faithfulness line by line where it matters",
    text: "Read the lines you intend to quote against the audio. Names, numbers, slang, and brand terms are where automatic transcription slips, so replay those exact moments before publishing. A real transcript flags its own uncertainty by staying word-for-word plausible, not by paraphrasing.",
  },
];

// Illustrative sample with segment timing so the completeness check in Step 3
// has something concrete to point at. Fictional wording, no real creator, no
// fabricated metrics. The gap between 00:07 and 00:19 is deliberate: it is the
// kind of jump a reviewer should replay in the video.
const SAMPLE_TRANSCRIPT = `Transcript — with segment timing
Detected language: English

[00:00] Three packaging changes doubled our repeat orders.
[00:03] First, we printed the size chart on the box itself.
[00:07]
[00:19] Second, we swapped the filler for a reusable insert.
[00:23] Third — and this one cost nothing — we wrote a thank-you card by hand.
[00:29] Returns dropped by a third in two months.`;

const FAQ = [
  {
    q: "What makes a TikTok transcript “real” rather than generated filler?",
    a: "A real transcript is produced from the video's own audio track and stays faithful to what was said, including the hesitations and the rough wording. The test is simple: replay a line against its moment in the video. If the words do not match the speech, or if a failed fetch returned plausible-looking text anyway, it is not a transcript you can quote.",
  },
  {
    q: "How do I know the transcript is complete?",
    a: "Two checks. First, count the topic and speaker turns while watching the video — each one should have a line in the transcript. Second, when the result includes segment timings, look for gaps of more than a few seconds between cues; those usually mark speech dropped under loud music, and replaying that stretch tells you whether text is missing.",
  },
  {
    q: "Why is part of the transcript missing on some videos?",
    a: "Almost always the audio, not the tool. A loud backing track under speech is the most common cause of dropped lines, followed by two people talking over each other. Music-only clips with on-screen text have nothing to transcribe at all — automatic transcription reads audio, not words rendered onto the frames.",
  },
  {
    q: "Is this free, and do I need an account?",
    a: "Yes and no. The free tier covers three transcripts per day, up to five minutes each, with no signup and no card. Cloud transcription does not automatically add the result to your Library.",
  },
  {
    q: "Can I use a real transcript as a direct quotation?",
    a: "Only after verification. Treat the output as a strong draft: read every line you plan to attribute to a person against the audio, especially names, numbers, and slang. Transcripts are AI-generated and can contain errors, so the quote becomes safe to publish only after that check.",
  },
];

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  robots: { index: true, follow: true },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: PATH,
  },
};

export default function RealTikTokTranscriptGuidePage() {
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
        <p className="mt-4 text-lg text-muted">
          A real TikTok transcript is one you can quote: faithful to the audio and complete, with
          no dropped lines. This guide walks through a free four-step workflow and the two checks
          that separate a usable transcript from plausible-looking filler.
        </p>
        <div className="mt-6">
          <Link
            href={TOOL_PATH}
            className="inline-block rounded-lg bg-irisdeep px-5 py-3 text-sm font-semibold text-white"
          >
            Open the Free TikTok Transcript Generator
          </Link>
        </div>

        <h2 className="mt-12 text-2xl font-bold">What “real” means for a transcript</h2>
        <p className="mt-3 text-body">
          Two properties, and they are checked differently. <strong>Real</strong> means the text
          was produced from the video&apos;s own audio and matches what was actually said — not a
          paraphrase, and never invented text for a video that could not be fetched.
          <strong> Complete</strong> means nothing is missing: every speaker turn and topic change
          in the video has a corresponding line. Most transcripts people distrust fail one of the
          two, and both are verifiable in about a minute once you know what to look for.
        </p>

        <h2 className="mt-12 text-2xl font-bold">Get a real transcript in four steps</h2>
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

        <h2 className="mt-12 text-2xl font-bold">What a checkable transcript looks like</h2>
        <p className="mt-3 text-body">
          The block below is an illustrative sample — not a real creator&apos;s video — with
          segment timing attached. Timing is what makes completeness checkable: you can see at a
          glance where the cues sit, and any suspicious gap points at an exact moment to replay.
        </p>
        <div className="my-6 rounded-xl border border-line bg-surface p-5">
          <div className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-irislight">
            Example transcript · illustrative only
          </div>
          <pre className="whitespace-pre-wrap font-mono text-[13px] leading-6 text-body">
            {SAMPLE_TRANSCRIPT}
          </pre>
        </div>
        <p className="mt-3 text-body">
          Notice the jump from 00:07 to 00:19. That is exactly the kind of gap a reviewer should
          replay in the video: either the speaker paused, or a line was lost under the music. A
          transcript without timings can still be checked — count topic turns instead — but you
          lose the ability to jump straight to the doubtful moment.
        </p>

        <h2 className="mt-12 text-2xl font-bold">Red flags that a transcript is not real</h2>
        <ul className="mt-3 list-disc space-y-1 pl-6 text-body">
          <li>
            Text appears for a link that failed to load — a real tool reports the fetch failure
            instead of returning plausible filler
          </li>
          <li>
            The wording is smooth and paraphrased where the speaker was rough or repetitive;
            transcripts that clean up speech are rewriting, not transcribing
          </li>
          <li>
            Names, usernames, or numbers look guessed — these are the words automatic
            transcription slips on, so a real result still needs them checked against the audio
          </li>
          <li>
            The text ends early or covers only part of the video, which usually means the clip
            exceeded a processing limit rather than the speech simply stopping
          </li>
        </ul>

        <h2 className="mt-12 text-2xl font-bold">Before you quote it</h2>
        <p className="mt-3 text-body">
          A transcript is a draft until the lines you rely on have been replayed against their
          moments. When every spoken segment needs to stay anchored to its source time — for
          citations, ad review, or fact-checking — the{" "}
          <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">
            timestamped transcript workflow
          </Link>{" "}
          keeps each line beside the second it was said.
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
            Run a video through the free{" "}
            <Link href={TOOL_PATH} className="text-irislight">
              TikTok transcript generator
            </Link>{" "}
            and apply the two checks above
          </li>
          <li>
            Need the method comparison instead?{" "}
            <Link href="/blog/how-to-get-tiktok-transcript" className="text-irislight">
              How to get a TikTok transcript
            </Link>{" "}
            weighs three approaches side by side
          </li>
          <li>
            Turn a verified transcript into caption files with the{" "}
            <Link href="/tiktok-subtitle-downloader" className="text-irislight">
              TikTok subtitle downloader
            </Link>
          </li>
          <li>
            Need subtitles or translations from the same video? The{" "}
            <Link href="/tiktok-video-transcript-generator" className="text-irislight">
              TikTok video transcript generator
            </Link>{" "}
            exports the spoken words as translated SRT, bilingual SRT, or WebVTT
          </li>
          <li>
            Comparing tools first? The{" "}
            <Link href="/tiktok-transcript-generator-alternatives" className="text-irislight">
              TikTok transcript generator alternatives
            </Link>{" "}
            compare free daily limits, pricing models, and exports
          </li>
        </ul>
      </main>
      <Footer />
    </>
  );
}
