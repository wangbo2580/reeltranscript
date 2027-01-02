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
    a: "On this page a minute pack or Pro unlocks SRT export when reliable segment times are available. Keep the free TXT if no timing is returned.",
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
    text: "Read the transcript on screen, copy it, or download it as a .txt file. Pro users can also choose to save it to their Library.",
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
          "TXT export, with SRT for minute pack or Pro users when reliable timestamps are available",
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

        <h2>Extract an Instagram Reel script with the source attached</h2>
        <p>
          Open Review script &amp; export lines in the result. The first and last timed lines give you a starting
          point for an opening and a closing. Listen to the Reel before assigning those roles. A greeting might
          be context, and the actual opening might arrive in the second line. Change the labels to match what you hear.
          When the transcript has no reliable timing, the review keeps the available text without guessing where a line starts.
        </p>
        <p>
          Suppose the transcript says “five boxes” but the speaker says “five bottles.” Enter the correction as a proposed
          line and accept it after listening. Put a visual detail such as “the label appears here” in the reviewer note.
          Download script TXT to keep the spoken draft, approved changes and notes separate. This review works on the
          current transcript without a second recognition request. Save the file before leaving or revising the main transcript.
        </p>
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

        <h2>Check the Reel address before you send it</h2>
        <p>When someone shares a Reel through a messaging app, the clipboard can contain their comment, a link and a tracking suffix. For example, imagine receiving “Watch the last step” followed by https://www.instagram.com/reel/Example123/?igsh=test. This is a made up address for checking the form. The preview should keep the Reel code and remove the extra query. You can inspect it without starting a transcription. Only submit a real public video you have permission to use.</p>
        <p>If the preview contains a different code from the one in your browser, stop and open the source again. A forwarded message can quote one video and link to another. Copy the address from the clip itself. If a TikTok link lands here by mistake, the form points to the TikTok tool. Copy the link before following that suggestion. A link from another platform will not turn into an Instagram source by changing its domain.</p>
        <p>A path containing “share” can lead through a redirect. Open it yourself and wait for the individual video to appear. Look for the direct Reel address and copy that final link. If the destination opens a feed, select the specific clip first. When the destination is a sign in screen, ask the creator for an authorized audio file or for the words directly. Paying for more minutes cannot grant access to a restricted post.</p>
        <h2>Separate the caption, the overlay and the voice</h2>
        <p>An Instagram creator can publish a long written description beneath a silent product demonstration. The first frame might show a title, the next show three steps and the last display a discount code. A transcript of the soundtrack could contain only a few spoken words. If you want the offer, check the written description and the final frame separately. A clean transcript of the voice cannot establish whether a written offer is still current.</p>
        <p>Consider a Reel where a baker says “double the amount” while a card on screen says “200 grams.” A useful transcript preserves exactly what the baker said. In a separate note, add the visible measurement and identify the frame where it appeared. When you turn those notes into a recipe, check whether the card shows the original amount or the doubled amount. Guessing from the spoken phrase alone can change the recipe even when every word was recognized correctly.</p>
        <p>For interview footage, watch for an opening question printed across the picture. The answer might begin with “yes” and continue for thirty seconds without repeating the question. Copy that question separately and label it as on-screen text. If you quote only the answer, include enough context for someone who never saw the clip to understand what the speaker agreed to.</p>
        <h2>Recover a useful transcript when the recording is difficult</h2>
        <p>Listen with headphones to the point where the text becomes uncertain. If a song gets louder as the speaker moves away from the microphone, compare the same phrase before and after the change. A second recording from the creator, a clean voice track or a copy made before the music was added can be more useful than submitting the same mix again. Keep any confirmed words you already have. Mark the missing section for review instead of filling in a plausible sentence.</p>
        <p>In a looping Reel, the opening sound may complete the sentence at the end. Play through the join once and note where the first full sentence starts. If the published video ends abruptly, make sure your notes distinguish a clipped sentence from a recognition error. For an edited quotation, begin at a complete thought and end before the cut. Retain the original word order so a reviewer can compare the passage to the video.</p>
        <p>A failure before the audio is available needs a different check. On a phone, try the public link in a signed out browser. If it plays there but the fetch still fails, keep the direct address and use the recovery guide above. If you own the recording, use the audio checker on your saved copy. A file with an audio track can still contain silence. A file that fails to decode needs a compatible export before you can judge what it contains.</p>
        <h2>From an Instagram transcript to translated subtitles</h2>
        <p>Take the original text with you before reviewing a translation. Check brand spellings, handles, dates and any words that identify a location. For a travel clip, a station name may look like an ordinary word in the target language. Keep the source spelling beside the translated name so a viewer can find the right sign. If the translation step fails, return to the original text and retry only the translation where offered. Avoid retranscribing audio you already have in writing.</p>
        <p>If you receive a timed file, compare a cue near the first spoken sentence with one near the end. A caption that starts in sync and drifts later usually needs a timing review before layout work. Once the timing is reliable, use the <Link href="/subtitle-line-breaker">subtitle line breaker for vertical video</Link> to see where a translation wraps. Check the <Link href="/subtitle-reading-speed">reading speed of the translated cues</Link> separately. An accurate translation may take longer to read than the speaker took to say the original.</p>
        <p>When timestamps are absent, copy the original transcript or save TXT. Use the first and last words of the intended passage as search anchors when you open the recording in an editor. Set the start and end by listening, then check the finished clip on a phone. The first line should appear with the speaker, and the final word should remain long enough to read before another Reel starts.</p>
        <h2>Privacy</h2>
        <p>
          We never ask for your Instagram credentials, and only publicly viewable Reels are
          supported. The source media is fetched to produce the transcript and is not retained.
          Transcripts are saved to your Library only if you are signed in and choose to save them.
        </p>

        <h2>Free text, a minute pack or Pro</h2>
        <p>
          Free gives you three transcripts per day, up to five minutes each, as .txt — no account,
          no card. For occasional timed exports, a one-time $4.99 pack adds 200 minutes for 12 months. Pro is $8/month for 300 transcripts and 900 minutes, clips up to 60 minutes, up
          to 10 links in one batch, an unlimited Library, and .srt export when the transcription
          step returns reliable timestamps for that clip.
        </p>

        <h2>Check what failed before sending a Reel again</h2>
        <p>If the video cannot be opened, check the public address first. When the address resolves but speech recognition fails, listen for a voice beneath the soundtrack. Use an authorized audio copy when available. If a connection drops and a status check is offered, check the existing request before starting a second one. A completed receipt can confirm processing even if the browser missed the text. Look for a saved result on the same device or in your Library.</p>
        <p>For a finished transcript, open Find a quote with context to compare neighboring lines. Keep the Reel address separately with your notes. You can also use the <Link href="/tiktok-quote-finder" className="text-irislight">pasted transcript search</Link> without a TikTok link. If a phone blocks copying, select the passage manually or save TXT. The <Link href="/guides/copy-tiktok-transcript-on-phone" className="text-irislight">paste check</Link> compares the original selection against what reached the destination.</p>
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
