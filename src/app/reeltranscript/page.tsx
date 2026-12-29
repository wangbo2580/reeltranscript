import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { safeJsonLd } from "@/lib/json-ld";
import { PRICE, SITE } from "@/lib/site";

const PATH = "/reeltranscript";

// Guide page for the vertical long-tail query "reeltranscript": searchers want
// to turn Instagram Reels (and other short videos) into text. The outline is
// fixed by the growth plan — what it is, three-step usage, an example result,
// free vs Pro comparison, and an FAQ that links to the two transcription tool
// pages. The conversion path is the embedded transcriber at the top of the
// page; when the free quota runs out, the tool's existing upgrade prompt and
// pricing anchor take over — no new payment logic lives on this page.

// FAQ answers render as ReactNode so two answers can carry internal links to
// the companion tool pages; each item keeps an `aText` plain-text twin so the
// JSON-LD FAQPage below mirrors exactly what is visible.
const FAQ: { q: string; a: React.ReactNode; aText: string }[] = [
  {
    q: "What is a reel transcript?",
    a: "It is the spoken audio of a Reel or short video returned as editable text. Audio cannot be skimmed, quoted, or pasted into a brief, so a reel transcript turns the words into copy you can read, search, translate, and reuse.",
    aText:
      "It is the spoken audio of a Reel or short video returned as editable text. Audio cannot be skimmed, quoted, or pasted into a brief, so a reel transcript turns the words into copy you can read, search, translate, and reuse.",
  },
  {
    q: "How do I transcribe an Instagram Reel?",
    a: (
      <>
        Copy the Reel&apos;s link, paste it into the tool at the top of this page, and press
        Transcribe Now. The{" "}
        <Link href="/instagram-transcript-generator" className="text-irislight">
          Instagram transcript generator
        </Link>{" "}
        covers the same workflow in more detail, including which Reel links work and why some
        fail.
      </>
    ),
    aText:
      "Copy the Reel's link, paste it into the tool at the top of this page, and press Transcribe Now. The Instagram transcript generator covers the same workflow in more detail, including which Reel links work and why some fail.",
  },
  {
    q: "Does reeltranscript work for TikTok videos too?",
    a: (
      <>
        Yes. The same tool accepts public TikTok links, and the{" "}
        <Link href="/tiktok-transcript-generator" className="text-irislight">
          TikTok transcript generator
        </Link>{" "}
        page walks through that workflow step by step, with the same free limits.
      </>
    ),
    aText:
      "Yes. The same tool accepts public TikTok links, and the TikTok transcript generator page walks through that workflow step by step, with the same free limits.",
  },
  {
    q: "Is reeltranscript free to use?",
    a: `Yes. The free tier gives you three transcripts per day, up to five minutes each, with no account and no credit card. TXT copy and download are included on every result.`,
    aText: `Yes. The free tier gives you three transcripts per day, up to five minutes each, with no account and no credit card. TXT copy and download are included on every result.`,
  },
  {
    q: "What happens when the free quota runs out?",
    a: `The tool shows its existing upgrade prompt: continue with the one-time 200-minute pack (${PRICE.creditPack}) or Pro (${PRICE.proMonthly}/month, ${PRICE.proAnnual}/year), which link to the plan comparison. You are only ever asked to pay after a result exists, never before.`,
    aText: `The tool shows its existing upgrade prompt: continue with the one-time 200-minute pack (${PRICE.creditPack}) or Pro (${PRICE.proMonthly}/month, ${PRICE.proAnnual}/year), which link to the plan comparison. You are only ever asked to pay after a result exists, never before.`,
  },
  {
    q: "Do you store my video or transcript?",
    a: "Cloud providers process media temporarily for transcription. Saving a transcript to your Library is optional. We record usage and billing details. Visit analytics require your consent.",
    aText:
      "Cloud providers process media temporarily for transcription. Saving a transcript to your Library is optional. We record usage and billing details. Visit analytics require your consent.",
  },
  {
    q: "Can I get timestamps and subtitle files?",
    a: "When the transcription step returns reliable segment times, the result can switch to a timestamped view. Timed .srt and .vtt subtitle exports belong to the paid plans and are offered only when reliable timing exists for that clip; TXT copy and download stay free.",
    aText:
      "When the transcription step returns reliable segment times, the result can switch to a timestamped view. Timed .srt and .vtt subtitle exports belong to the paid plans and are offered only when reliable timing exists for that clip; TXT copy and download stay free.",
  },
];

// Three-step tutorial, per the outline.
const STEPS = [
  {
    name: "Copy the Reel link",
    text: "Open the Instagram Reel (or TikTok), tap Share, and choose Copy link. The link must point to the individual video — a profile or explore page will not work.",
  },
  {
    name: "Paste it and press Transcribe Now",
    text: "Paste the public link into the tool at the top of this page and start. It is the same free transcriber as the homepage: spoken language is detected automatically across 30+ languages, and the free tier needs no account and no card.",
  },
  {
    name: "Read, copy, or download",
    text: "Read the transcript on screen, copy it, or download it as a .txt file. Switch to the timestamped view when the source provides segment timing; timed .srt and .vtt subtitle exports come with the minute pack or Pro.",
  },
];

// Illustrative plain-text sample for the example-output block. Fictional
// wording, no real creator, no fabricated metrics or accuracy claims.
const SAMPLE_TRANSCRIPT = `Transcript — plain text
Detected language: English

I used to lose the best customer questions after answering them.
Now I save one useful answer and turn it into a short product demo.
The question gives me the opening, and the answer gives me the steps.
I check the wording before sharing the clip with my team.`;

export const metadata: Metadata = {
  title: "reeltranscript — Turn Instagram Reels Into Text",
  description:
    "reeltranscript is the guide and free tool for turning Instagram Reels and short videos into text. Follow the three steps, see an example result, compare free limits vs Pro, and get your questions answered.",
  alternates: { canonical: PATH },
  openGraph: {
    title: "reeltranscript — Turn Instagram Reels Into Text",
    description:
      "Paste a public Reel link and turn its spoken audio into editable text — three-step guide, example output, and free limits explained.",
    url: PATH,
  },
  twitter: {
    card: "summary_large_image",
    title: "reeltranscript — Turn Instagram Reels Into Text",
    description:
      "Paste a public Reel link and turn its spoken audio into editable text — three-step guide, example output, and free limits explained.",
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
          "Turn public Instagram Reel and TikTok links into editable text transcripts, with automatic language detection, timestamps when available, and TXT export.",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: [
          "Transcribe public Instagram Reel and TikTok links to text",
          "Automatic speech-language detection across 30+ languages",
          "Timestamped reading view when reliable segment times exist",
          "TXT copy and download on the free tier; SRT and VTT on paid plans",
          "No account required on the free tier",
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQ.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.aText },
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
        h1="Reeltranscript"
        h1Accent="— Turn Instagram Reels Into Text"
        subhead="Paste one public Reel or TikTok share message. Check the address, turn the speech into editable text and download TXT. Start free without signing in."
        placeholder="https://www.instagram.com/reel/..."
        platform="Instagram"
        currentSlug={PATH}
        defaultViewMode="timestamped"
        relatedHrefs={[
          "/instagram-transcript-generator",
          "/tiktok-transcript-with-timestamps",
          "/tiktok-script-extractor",
        ]}
      >
        <h2>What is reeltranscript?</h2>
        <p>
          reeltranscript is the tool behind this page: paste a public Instagram Reel (or TikTok)
          link and it returns the spoken audio as text you can read, search, quote, and reuse.
          Audio on its own cannot be skimmed, cited, or pasted into a brief, so the tool turns
          the link into a clean transcript, adds a timestamped reading view when the source
          provides reliable timing, and exports TXT free on every result.
        </p>
        <p>
          It runs in the browser with nothing to install. No account is needed on the free tier,
          and only publicly viewable videos are supported — private, deleted, age-restricted,
          and region-locked media cannot be accessed.
        </p>

        <h2>How to turn a Reel into text in three steps</h2>
        <ol>
          {STEPS.map((step, i) => (
            <li key={step.name}>
              <strong>
                Step {i + 1} — {step.name}.
              </strong>{" "}
              {step.text}
            </li>
          ))}
        </ol>
        <p className="mt-4">
          <Link
            href="#transcript-tool"
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-iris px-5 text-sm font-semibold text-white transition hover:bg-irisdeep"
          >
            Transcribe Now — Free
          </Link>{" "}
          <span className="text-[13px] text-muted">
            jumps to the tool at the top of this page.
          </span>
        </p>

        <h2>What the result looks like</h2>
        <p>
          The block below is an illustrative sample of the output format — it is not a real
          creator&apos;s video and carries no performance claims. If a link cannot be fetched,
          the tool reports the failure instead of inventing text.
        </p>
        <div className="my-6 rounded-xl border border-line bg-surface p-5">
          <div className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-irislight">
            Example output · illustrative only
          </div>
          <pre className="whitespace-pre-wrap font-mono text-[13px] leading-6 text-body">
            {SAMPLE_TRANSCRIPT}
          </pre>
        </div>
        <p>
          When the transcription returns reliable segment times, the result can switch to a
          timestamped view so each spoken line sits beside its start time — useful for checking
          quotes against the video before you publish.
        </p>

        <h2>Free vs Pro</h2>
        <p>
          The free tier covers a daily habit with no account. When the daily quota is used up,
          the tool shows its existing upgrade prompt — nothing on this page adds new payment
          steps. A one-time 200-minute pack covers occasional longer videos, and Pro removes the
          daily cap for recurring work.
        </p>
        <div className="my-6 overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[480px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-iris/[0.08]">
                <th scope="col" className="border-b border-linesub px-4 py-3 font-semibold text-ink">
                  What you get
                </th>
                <th scope="col" className="border-b border-linesub px-4 py-3 font-semibold text-ink">
                  Free
                </th>
                <th scope="col" className="border-b border-linesub px-4 py-3 font-semibold text-ink">
                  Pro
                </th>
              </tr>
            </thead>
            <tbody className="text-muted">
              <tr>
                <th scope="row" className="border-b border-linesub px-4 py-3 font-normal text-body">
                  Transcripts
                </th>
                <td className="border-b border-linesub px-4 py-3">3 per day, no account</td>
                <td className="border-b border-linesub px-4 py-3">300 per month</td>
              </tr>
              <tr>
                <th scope="row" className="border-b border-linesub px-4 py-3 font-normal text-body">
                  Max length per video
                </th>
                <td className="border-b border-linesub px-4 py-3">5 minutes</td>
                <td className="border-b border-linesub px-4 py-3">60 minutes</td>
              </tr>
              <tr>
                <th scope="row" className="border-b border-linesub px-4 py-3 font-normal text-body">
                  Transcription minutes
                </th>
                <td className="border-b border-linesub px-4 py-3">Covered by the daily cap</td>
                <td className="border-b border-linesub px-4 py-3">900 per month</td>
              </tr>
              <tr>
                <th scope="row" className="border-b border-linesub px-4 py-3 font-normal text-body">
                  Plain-text TXT copy and download
                </th>
                <td className="border-b border-linesub px-4 py-3">Included</td>
                <td className="border-b border-linesub px-4 py-3">Included</td>
              </tr>
              <tr>
                <th scope="row" className="border-b border-linesub px-4 py-3 font-normal text-body">
                  SRT / VTT subtitle exports
                </th>
                <td className="border-b border-linesub px-4 py-3">
                  With the one-time 200-minute pack
                </td>
                <td className="border-b border-linesub px-4 py-3">Included</td>
              </tr>
              <tr>
                <th scope="row" className="px-4 py-3 font-normal text-body">
                  Library saves
                </th>
                <td className="px-4 py-3">Up to 20 items</td>
                <td className="px-4 py-3">Unlimited</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-[13px] text-muted">
          The 200-minute pack is a one-time {PRICE.creditPack}. Pro is {PRICE.proMonthly}/month
          or {PRICE.proAnnual}/year.{" "}
          <Link href="/#pricing" className="text-irislight">
            Compare the minute pack and Pro
          </Link>
          .
        </p>

        <section>
          <h2>Did someone send you a Reel in a message?</h2>
          <p>Try pasting the message you received into the box above. Read the address that appears before you start. When a single supported Instagram Reel or TikTok video is recognized, the preview helps you check the destination without sending the surrounding conversation for transcription. Take a moment to compare the video identifier with the link in the original message.</p>
          <p>If the message includes two posts, choose one. A common example is a friend sending the original tutorial followed by a shorter version from another account. Open both in the app and look for the particular demonstration you remember. Copy the address from that post. If both versions matter, save a note for each so you can compare the wording later.</p>
          <p>A profile can show the right person and the wrong video. On a profile grid, open the individual Reel, find the share control inside it and copy that address. If the link still opens a collection, return to the sender and ask which item contains the line. For a public post that stops opening outside your account, use the <Link href="/instagram-transcript-not-working">Reel troubleshooting steps</Link>.</p>
          <h2>Find a useful sentence in the example above</h2>
          <p>Imagine the person reviewing the customer question example asks where the idea for the opening comes from. The first line explains the old problem. The second describes a habit. The third tells you which part of the conversation becomes the opening. A search for the word “opening” takes you closer to the answer than a search for “customer” alone.</p>
          <p>Copy the third sentence into your working note. Then read it with the previous sentence attached. The extra context explains what the speaker saves and how they use it. When you work with a real Reel, replay those sentences together to check the quotation. If the speaker gives a qualification in the next breath, keep that part too.</p>
          <p>For practice with a playable recording, open the <Link href="/#example">measurement exercise</Link>. Compare the number in the draft with the number you hear. Correct the line before copying it. Go back to the audio and listen for the final action. A transcript can contain a perfectly spelled measurement while omitting the instruction that makes it useful.</p>
          <h2>What should you keep from a Reel?</h2>
          <p>For a personal reminder, start with one sentence that names the action and the condition for doing it. Add enough information to find the source again. A saved note that says “leave it for ten minutes” can be difficult to interpret a week later. Write the object of the instruction next to the quotation if the speaker identifies it only by pointing.</p>
          <p>For an interview, preserve the question as well as the reply. Put your own explanation on a new line. Listen for a change in voice before assigning a name. A reaction clip can switch between the original speaker and a commentator with very little silence. The account that published the clip may belong to neither person.</p>
          <p>For a caption project, decide which recording you will edit. An exported draft on your phone may start with a countdown that the public Reel omits. Match the first spoken word and the last one to the intended cut. If the words match but the times differ, keep the text and realign the captions against the version you plan to deliver.</p>
          <h2>When the copy looks shorter than the video</h2>
          <p>Play the beginning of the video without looking at the screen. If you hear music followed by a spoken sentence, the transcript can start later than the title card. Look at the end as well. A closing card can give a website or an offer in writing after the narration stops. Keep those visual details in a separate note for the editor.</p>
          <p>If an audible passage is missing, identify the words on either side of it. Search for those words in the saved document. A narrow preview can hide several lines below a scroll area. If both phrases appear next to each other and you can still hear another sentence between them, review the original manually and mark where you supplied the correction.</p>
          <h2>Check your result before using another attempt</h2>
          <p>An error before the video is recognized calls for a link check. An interruption after processing begins calls for a status check. If the status control appears, use it before resubmitting. A pending job can still finish. When a completed request is reported, look for a saved copy on the device or in the Library if you chose to save it. A status message alone does not reconstruct a lost document.</p>
          <p>If the words are already on screen, save them first. Download TXT and open the file in your notes app. Search for the last phrase you reviewed. If your phone blocks the clipboard, select the manual copy field or use the downloaded document. Starting again cannot grant browser clipboard permission.</p>
          <p>Keep the source language version while you prepare a translation or a shorter summary. A phrase that works as a heading may omit the condition that matters most to your reader. Put the original line beside the edited one for review, then label which version you intend to publish. This gives the next person a way to check the decision without repeating the transcription.</p>
        </section>
        <h2>Related tool guides</h2>
        <ul>
          <li>
            <Link href="/guides/reel-transcript" className="text-irislight">
              How to transcribe a Reel
            </Link>{" "}
            — find the spoken words when the post caption only gives a summary.
          </li>
          <li>
            <Link href="/reeltranscript-review" className="text-irislight">
              Our ReelTranscript review
            </Link>{" "}
            — see what to check before quoting a speaker or exporting subtitles.
          </li>
          <li>
            <Link href="/instagram-transcript-generator" className="text-irislight">
              Instagram Transcript Generator
            </Link>{" "}
            — the Reel-specific workflow, including which links work and what to do when a
            transcript comes back thin or empty.
          </li>
          <li>
            <Link href="/tiktok-transcript-generator" className="text-irislight">
              TikTok Transcript Generator
            </Link>{" "}
            — the same free tool applied to public TikTok links.
          </li>
        </ul>

        <h2>Privacy and honest limits</h2>
        <p>
          Only publicly viewable videos are supported, and we never ask for platform
          credentials. Cloud providers process media temporarily for transcription. Saving a transcript to your Library is optional. We record usage and billing details. Visit analytics require your consent.
        </p>
        <p>
          Transcripts are AI-generated — expect the usual machine-transcription mistakes on
          proper nouns, slang, and strong accents, and verify names, numbers, and quotations
          against the video before use. ReelTranscript is not affiliated with, endorsed by, or
          sponsored by TikTok, Instagram, or Meta.
        </p>

        <h2>Frequently asked questions</h2>
        {FAQ.map((item) => (
          <div key={item.q}>
            <h3>{item.q}</h3>
            <p>{item.a}</p>
          </div>
        ))}
      </SeoLanding>
    </>
  );
}
