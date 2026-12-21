import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { safeJsonLd } from "@/lib/json-ld";
import { SITE } from "@/lib/site";

// Guide page for the "reel transcript" query family (reel transcript /
// reels transcript / reeltranscript). Search Console shows these queries
// reaching the site with no dedicated page, so this guide answers the real
// job — turning an Instagram Reel into text — with both workflows the site
// supports (paste the link, upload the audio), an honest description of the
// output (copyable TXT, timestamps, SRT/VTT export), and a FAQ. It renders no
// interactive form itself and links into the home tool plus the related
// TikTok guide and Instagram tool page, matching the structure of the other
// guide pages in this directory.
const PATH = "/guides/reel-transcript";
const HOME_TOOL_PATH = "/";
const UPLOAD_TOOL_PATH = "/tools/mp3-to-text";
const TIKTOK_GUIDE_PATH = "/guides/real-tiktok-transcript";
const INSTAGRAM_TOOL_PATH = "/instagram-transcript-generator";
const TITLE = "Reel Transcript — Turn an Instagram Reel into Text, Free";
const DESCRIPTION =
  "How to get a Reel transcript: paste the Reel link or upload the audio, copy the TXT, read every line beside its timestamp, or export SRT/VTT subtitles. A free step-by-step guide with FAQ.";
const H1 = "How to Get a Reel Transcript";

// Method 1 — the link path, which mirrors the flow of the home tool.
const LINK_STEPS = [
  {
    name: "Copy the public Reel link",
    text: "Open the Reel on Instagram, tap Share, then Copy link. The link must point to one public Reel — a profile URL, an explore URL, or anything behind a private account cannot be fetched.",
  },
  {
    name: "Paste it into the transcript tool",
    text: "Open the free ReelTranscript tool and paste the link into the box. The spoken language is detected from the audio, so the transcript comes back in the language actually spoken — there are no settings to pick.",
  },
  {
    name: "Run the transcription",
    text: "Start the job. The Reel's audio is fetched and transcribed right in the browser — nothing to install and no account needed on the free tier, which covers three transcripts per day for clips up to five minutes.",
  },
  {
    name: "Review the draft where it matters",
    text: "Read the lines you intend to quote against the audio. Names, numbers, brand terms, and slang are where automatic transcription slips, and speech under loud music can come back thin — replay those moments before you rely on the text.",
  },
];

// Method 2 — the upload path, for audio already saved locally.
const UPLOAD_STEPS = [
  {
    name: "Get the audio file",
    text: "Save the Reel video or extract its audio first — MP3, M4A, or WAV all work. This path also fits audio you already have on hand: a saved live, a voiceover draft, or a recording someone shared with you as a file.",
  },
  {
    name: "Upload it to the MP3 to Text tool",
    text: "Open the MP3 to Text tool and upload the file instead of pasting a link. Use this path when the Instagram link will not resolve, or when you are working from downloaded audio rather than a live post.",
  },
  {
    name: "Transcribe and review",
    text: "Run the job and review the result the same way as the link path: check names, numbers, and any line that sat under loud music against the original audio before you quote or publish it.",
  },
];

// Illustrative timed output so the output section has something concrete to
// point at. Fictional wording, no real creator, no fabricated metrics.
const SAMPLE_TRANSCRIPT = `Reel transcript — timed output
Detected language: English

[00:00] This one change cut my coffee budget almost in half.
[00:04] I stopped buying single-serve pods completely.
[00:09] Now I batch one cold brew on Sunday nights.
[00:14] Three minutes of prep covers the whole week.
[00:18] A bag of beans runs about six dollars.
[00:22] The full ratio is in my bio if you want it.`;

// Every Q&A here is also rendered as visible copy below — structured data
// must never claim content the visitor cannot see.
const FAQ = [
  {
    q: "How do I get a transcript of a Reel?",
    a: "Copy the Reel link from Instagram's share sheet, paste it into the free ReelTranscript tool, and the spoken audio comes back as text. No account is required on the free tier: three transcripts per day, clips up to five minutes, export as .txt.",
  },
  {
    q: "Is the Reel transcript free?",
    a: "Yes. The free tier covers three transcripts per day, up to five minutes each, with no signup and no credit card. Longer clips, more volume, and SRT/VTT subtitle export are covered by the one-time minute pack or a Pro subscription.",
  },
  {
    q: "Do I need an Instagram account or password?",
    a: "No. Only publicly viewable Reels are supported, and the tool never asks for Instagram credentials. If the link cannot be fetched — private, deleted, or region-locked posts — the attempt fails cleanly and is not counted against your daily allowance.",
  },
  {
    q: "Can I get the transcript with timestamps, as SRT or VTT?",
    a: "Yes, on paid tiers. When the transcription step returns reliable segment times for a clip, the minute pack and Pro plans can download the timed transcript as an SRT file for video editors or a WebVTT file for web players. The free tier exports copy-ready .txt.",
  },
  {
    q: "Which Reels cannot be transcribed?",
    a: "Private, deleted, age-restricted, and region-locked Reels cannot be reached, and a Reel with no spoken words has nothing to transcribe. Speech buried under loud music often comes back thin, so check those stretches against the audio.",
  },
  {
    q: "Can I transcribe a Reel without the link?",
    a: "Yes. Extract or save the audio and upload it to the MP3 to Text tool instead of pasting a link. The result is the same style of transcript, and it also works for audio with no Instagram post behind it at all.",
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

export default function ReelTranscriptGuidePage() {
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
        name: "How to get a Reel transcript from the link",
        description:
          "Turn a public Instagram Reel into text by pasting its link into the free transcript tool.",
        step: LINK_STEPS.map((step, index) => ({
          "@type": "HowToStep",
          position: index + 1,
          name: step.name,
          text: step.text,
          url: `${SITE.url}${PATH}#link-step-${index + 1}`,
        })),
      },
      {
        "@type": "HowTo",
        name: "How to transcribe a Reel by uploading the audio",
        description:
          "Transcribe a Reel without its link by uploading the saved or extracted audio file.",
        step: UPLOAD_STEPS.map((step, index) => ({
          "@type": "HowToStep",
          position: index + 1,
          name: step.name,
          text: step.text,
          url: `${SITE.url}${PATH}#upload-step-${index + 1}`,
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
          A Reel transcript turns the spoken audio of an Instagram Reel into text you can read,
          search, quote, and reuse. This guide covers both ways to get one — paste the Reel link,
          or upload the audio file — plus what the output gives you: copyable TXT, timestamps, and
          SRT/VTT subtitle export.
        </p>
        <p className="mt-3 text-lg text-muted">
          Quick answer: copy the Reel link from the share sheet, paste it into the{" "}
          <Link href={HOME_TOOL_PATH} className="text-irislight">
            free Reel transcript tool
          </Link>
          , and the spoken words come back as editable text. No link? Upload the audio to the{" "}
          <Link href={UPLOAD_TOOL_PATH} className="text-irislight">
            MP3 to Text tool
          </Link>{" "}
          instead. The full walkthrough and FAQ follow.
        </p>
        <div className="mt-6">
          <Link
            href={HOME_TOOL_PATH}
            className="inline-block rounded-lg bg-irisdeep px-5 py-3 text-sm font-semibold text-white"
          >
            Open the Free Reel Transcript Tool
          </Link>
        </div>

        <h2 className="mt-12 text-2xl font-bold">Two ways to turn a Reel into text</h2>
        <p className="mt-3 text-body">
          ReelTranscript supports both paths for a Reel transcript. The link path fetches the
          public Reel directly and is usually fastest. The upload path works from audio you
          already have, which helps when a link will not resolve or when the words live in a file
          instead of a live post. Both detect the spoken language automatically, and neither asks
          for an Instagram login.
        </p>

        <h2 className="mt-12 text-2xl font-bold">Method 1 — Paste the Reel link</h2>
        <ol className="mt-4 space-y-6">
          {LINK_STEPS.map((step, index) => (
            <li key={step.name} id={`link-step-${index + 1}`}>
              <h3 className="text-lg font-semibold">
                Step {index + 1} — {step.name}
              </h3>
              <p className="mt-1 text-body">{step.text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-body">
          The{" "}
          <Link href={HOME_TOOL_PATH} className="text-irislight">
            free Reel transcript tool
          </Link>{" "}
          takes the link straight from Instagram&apos;s share sheet.
        </p>

        <h2 className="mt-12 text-2xl font-bold">Method 2 — Upload the audio file</h2>
        <ol className="mt-4 space-y-6">
          {UPLOAD_STEPS.map((step, index) => (
            <li key={step.name} id={`upload-step-${index + 1}`}>
              <h3 className="text-lg font-semibold">
                Step {index + 1} — {step.name}
              </h3>
              <p className="mt-1 text-body">{step.text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-body">
          The{" "}
          <Link href={UPLOAD_TOOL_PATH} className="text-irislight">
            MP3 to Text tool
          </Link>{" "}
          handles the upload path in the same browser session — no install, and no account on the
          free tier.
        </p>

        <h2 className="mt-12 text-2xl font-bold">What the Reel transcript looks like</h2>
        <p className="mt-3 text-body">
          The sample below is illustrative — not a real creator&apos;s Reel — but it shows the
          shape of the output: one line per spoken segment, each anchored to the moment it was
          said.
        </p>
        <div className="my-6 rounded-xl border border-line bg-surface p-5">
          <div className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-irislight">
            Example Reel transcript · illustrative only
          </div>
          <pre className="whitespace-pre-wrap font-mono text-[13px] leading-6 text-body">
            {SAMPLE_TRANSCRIPT}
          </pre>
        </div>

        <h3 className="mt-8 text-lg font-semibold">Copy the TXT</h3>
        <p className="mt-1 text-body">
          The transcript is copy-paste ready. Copy it straight into notes, a brief, a caption
          draft, or research files, or download it as a .txt file — the free-tier export, with no
          account required to read or copy the text.
        </p>

        <h3 className="mt-6 text-lg font-semibold">Use the timestamps</h3>
        <p className="mt-1 text-body">
          When segment timing is returned, every line keeps the second it was spoken, so a
          doubtful word points at an exact moment to replay rather than a full rewatch. Timestamps
          are also what make subtitle files possible — the same timing powers the SRT and VTT
          exports below.
        </p>

        <h3 className="mt-6 text-lg font-semibold">Export SRT or VTT</h3>
        <p className="mt-1 text-body">
          The minute pack and Pro plans can download the timed transcript as an SRT file for video
          editors or a WebVTT file for web players. Subtitle export is offered only when the
          transcription step returns reliable segment times for that clip; otherwise the TXT copy
          is the dependable output. Already have an SRT or VTT that needs cleaning up? The{" "}
          <Link href="/tiktok-subtitle-downloader" className="text-irislight">
            subtitle downloader
          </Link>{" "}
          produces editable caption files in all three formats.
        </p>

        <h2 className="mt-12 text-2xl font-bold">Which Reels can be transcribed</h2>
        <p className="mt-3 text-body">
          Only publicly viewable Reels can be fetched — private, deleted, age-restricted, and
          region-locked posts return nothing, and the tool never asks for an Instagram login. A
          Reel with no spoken words has nothing to transcribe, and speech buried under loud music
          often comes back thin. Machine transcription also slips on proper nouns, slang, and
          strong accents, so read the lines you plan to quote against the audio before publishing.
        </p>

        <h2 className="mt-12 text-2xl font-bold">Related guides and tools</h2>
        <ul className="mt-3 list-disc space-y-1 pl-6 text-body">
          <li>
            Working from TikTok instead? The{" "}
            <Link href={TIKTOK_GUIDE_PATH} className="text-irislight">
              How to Get a TikTok Transcript
            </Link>{" "}
            guide shows the two checks that confirm a transcript is real — faithful to the audio,
            with no dropped lines.
          </li>
          <li>
            The{" "}
            <Link href={INSTAGRAM_TOOL_PATH} className="text-irislight">
              Instagram Reel to Text
            </Link>{" "}
            tool page turns a public Reel link into editable text and details which Reels fail and
            why.
          </li>
          <li>
            Need caption files rather than plain text? The{" "}
            <Link href="/tiktok-subtitle-downloader" className="text-irislight">
              TikTok subtitle downloader
            </Link>{" "}
            creates editable SRT, VTT, and TXT captions.
          </li>
        </ul>

        <h2 className="mt-12 text-2xl font-bold">Reel transcript FAQ</h2>
        {FAQ.map((item) => (
          <div key={item.q} className="mt-6">
            <h3 className="text-lg font-semibold">{item.q}</h3>
            <p className="mt-1 text-body">{item.a}</p>
          </div>
        ))}
      </main>
      <Footer />
    </>
  );
}
