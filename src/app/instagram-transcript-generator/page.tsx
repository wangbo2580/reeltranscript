import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { safeJsonLd } from "@/lib/json-ld";

export const metadata: Metadata = {
  title: "Instagram Transcript Generator — Free",
  description:
    "Paste a public Instagram Reel link and get its spoken audio as editable text. Free, no account needed. Public Reels only.",
  alternates: { canonical: "/instagram-transcript-generator" },
  // Released to the index on 2026-12-06 (user decision after functional review).
  // Evidence: production funnel 2026-11-01→12-05 shows 147/150 resolver successes
  // outside the Nov 19-22 RapidAPI outage, plus clean live probes (see
  // operations/logs/operations-log.md). Roll back to index:false if the
  // instagram resolver success rate stays below 70% over 7 days.
  robots: { index: true, follow: true },
  openGraph: {
    title: "Instagram Transcript Generator — Free",
    description: "Paste a public Reel link and turn its spoken audio into text.",
    url: "/instagram-transcript-generator",
  },
};

// Every Q&A here is also rendered as visible copy below — structured data must
// never claim content the visitor cannot see.
const FAQ = [
  {
    q: "How do I get the transcript of an Instagram Reel?",
    a: "Copy the Reel's link from the share sheet, paste it into the box at the top of this page, and the spoken audio is converted to text. No account is required on the free tier.",
  },
  {
    q: "Is it free?",
    a: "Yes. Three transcripts per day, up to five minutes each, exported as .txt, with no account and no credit card. Pro is $8/month for 300 transcripts, 900 minutes, and clips up to 60 minutes.",
  },
  {
    q: "Do I need an Instagram account or password?",
    a: "No. Only publicly viewable Reels are supported, and we never ask for your Instagram credentials.",
  },
  {
    q: "Which Reels cannot be transcribed?",
    a: "Private, deleted, age-restricted, and region-locked Reels cannot be accessed. Reels with no spoken words, or with speech buried under loud music, will return little or nothing.",
  },
  {
    q: "Do you store my video?",
    a: "No. The source media is fetched to produce the transcript and is not retained. Transcripts are saved to your Library only if you are signed in and choose to save them.",
  },
  {
    q: "Can I get subtitles with timestamps?",
    a: "Timestamped .srt export is a Pro feature, and it is offered only when the transcription step actually returns reliable segment times for that clip.",
  },
  {
    q: "Is there an Instagram transcript generator with no login?",
    a: "Yes. This one works without an account on the free tier: three transcripts a day, up to five minutes each, exported as .txt. Signing in adds a Library and Pro features, but it is not required to read or copy the text.",
  },
  {
    q: "Can I transcribe a Reel from a private Instagram account?",
    a: "No. Private, deleted, age-restricted, and region-locked Reels cannot be accessed, and the tool never asks for your Instagram login. Only publicly viewable Reels work.",
  },
  {
    q: "Why did my Reel fail with \"private, deleted, or unsupported\"?",
    a: "The fetch step could not reach the video. Check that the link opens in a logged-out browser window, that it points to a single Reel rather than a profile, and that the post is public. Failed fetches are not counted against your daily allowance.",
  },
  {
    q: "Can I transcribe Reels spoken in other languages?",
    a: "Yes. Spoken language is detected automatically and the transcript comes back in the language that was spoken. Translation into another language is a separate step.",
  },
];

const HOW_TO_STEPS = [
  {
    name: "Copy the Reel link",
    text: "Open the Reel, tap Share, and choose Copy link. A profile or explore URL will not work — it has to be the link to the individual Reel.",
  },
  {
    name: "Paste it into the box",
    text: "Paste the link into the field at the top of this page and start the transcription.",
  },
  {
    name: "Copy or download the text",
    text: "Read the transcript on screen, copy it, or download it as a .txt file. Signed-in users can also save it to their Library.",
  },
];

export default function InstagramTranscriptGeneratorPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "ReelTranscript Instagram Reel Transcript Generator",
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web",
        url: "https://reeltranscript.com/instagram-transcript-generator",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: [
          "Transcribe public Instagram Reels to text",
          "No account required on the free tier",
          "Automatic spoken-language detection",
          "TXT export, with SRT for Pro when reliable timestamps are available",
        ],
      },
      {
        "@type": "HowTo",
        name: "How to get the transcript of an Instagram Reel",
        description:
          "Turn the spoken audio of a public Instagram Reel into editable text from a link, with no account and nothing to install.",
        totalTime: "PT1M",
        supply: [{ "@type": "HowToSupply", name: "A link to a public Instagram Reel" }],
        tool: [{ "@type": "HowToTool", name: "A web browser" }],
        step: HOW_TO_STEPS.map((step, i) => ({
          "@type": "HowToStep",
          position: i + 1,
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
        h1="Instagram Transcript"
        h1Accent="Generator for Reels"
        subhead="Paste a public Instagram Reel link and turn its spoken audio into searchable text. Free, no account needed — public Reels only."
        placeholder="https://www.instagram.com/reel/..."
        platform="Instagram"
        currentSlug="/instagram-transcript-generator"
      >
        <p>
          On your phone, open a Reel and tap Share → Copy link. Paste the whole message above to
          preview the clean address. <Link href="/instagram-transcript-not-working">Fix a link that fails</Link>
          {" "}or <Link href="/instagram-subtitle-downloader">check Reel subtitles for your edit</Link>.{" "}
          <Link href="/guides/instagram-reels-no-audio">No sound? Check a saved video locally</Link>.
        </p>
        <p>Working with a Reel? <Link href="/instagram-reel-translator">Check the original and translated lines together</Link>.</p>
        <h2>From a Reel link to text you can actually edit</h2>
        <p>
          Reels are awkward to work with precisely because the words only exist as audio. You
          cannot search them, quote them, translate them, or paste them into a brief. This page
          takes the link and gives the spoken words back as plain text, so the video becomes
          something you can read at your own speed and reuse.
        </p>
        <p>
          It runs in the browser with nothing to install, no Instagram login, and no account on the
          free tier. Paste the link, get the text.
        </p>

        <h2>How to get an Instagram Reel transcript</h2>
        <ol>
          {HOW_TO_STEPS.map((step) => (
            <li key={step.name}>
              <strong>{step.name}.</strong> {step.text}
            </li>
          ))}
        </ol>

        <h2>What people use Reel transcripts for</h2>
        <ul>
          <li>
            <strong>Repurposing.</strong> Turn a Reel you already published into a caption, a
            newsletter section, or a blog paragraph without retyping it by ear.
          </li>
          <li>
            <strong>Competitive research.</strong> Read what a creator in your niche actually says,
            instead of guessing from the visuals and the caption.
          </li>
          <li>
            <strong>Accessibility and note-taking.</strong> Read a Reel in a quiet room, or keep a
            written record of a recipe, workout, or tutorial you want to come back to.
          </li>
          <li>
            <strong>Translation prep.</strong> Get the source text first, then translate it with
            whichever tool you already trust.
          </li>
        </ul>

        <h2>Honest limits</h2>
        <p>
          Instagram support has real limits, and we would rather say so plainly than let you find
          out on a link that matters. Private, deleted, age-restricted, and region-locked Reels
          cannot be accessed at all. Speech buried under loud music transcribes poorly, and a Reel
          with no talking has nothing to transcribe.
        </p>
        <p>
          Transcription is automatic, so expect the usual machine-transcription mistakes on proper
          nouns, slang, and strong accents — read it before you publish it. When a link fails, the
          error message says whether the fetch step or the transcription step failed, so you are
          not left guessing. The{" "}
          <Link
            href="/blog/instagram-reel-to-text"
            className="text-irislight underline decoration-iris/35 underline-offset-4"
          >
            guide to converting a Reel to text
          </Link>{" "}
          covers which link formats work and what to do when a transcript comes back thin or
          empty.
        </p>

        <h2>Privacy</h2>
        <p>
          We never ask for your Instagram credentials, and only publicly viewable Reels are
          supported. The source media is fetched to produce the transcript and is not retained.
          Transcripts are saved to your Library only if you are signed in and choose to save them.
        </p>

        <h2>Free and Pro</h2>
        <p>
          Free gives you three transcripts per day, up to five minutes each, as .txt — no account,
          no card. Pro is $8/month for 300 transcripts and 900 minutes, clips up to 60 minutes, up
          to 10 links in one batch, an unlimited Library, and .srt export when the transcription
          step returns reliable timestamps for that clip.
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
