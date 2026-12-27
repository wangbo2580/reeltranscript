import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { TranscribeTool } from "@/components/TranscribeTool";
import { safeJsonLd } from "@/lib/json-ld";
import { SITE } from "@/lib/site";
import { CANONICAL_HOST } from "@/lib/canonical-host";

// Standalone tool page for the "tiktok transcript generator" query. The reused
// TranscribeTool is the first screen; body copy is written fresh so it does not
// repeat the homepage product page, /tiktok-transcript-generator-alternatives,
// or the blog tutorials.
const PATH = "/tiktok-transcript-generator";
const TITLE = "TikTok Transcript Generator — Free Online, No Sign-Up";
const DESCRIPTION =
  "This free online TikTok transcript generator turns any public TikTok link into editable transcript text — three transcripts a day without an account, TXT copy and download included.";

// Self-referencing canonical pinned to the production host.
const CANONICAL_URL = `https://${CANONICAL_HOST}${PATH}`;

// Page-local FAQ. Question stems deliberately differ from the homepage FAQ
// extras and the alternatives guide; every answer mirrors copy visible here.
// Answers render as ReactNode so key answers can carry internal links to the
// companion workflow pages; each item keeps an `aText` plain-text twin so the
// JSON-LD FAQPage below mirrors exactly what is visible.
const FAQ: { q: string; a: React.ReactNode; aText: string }[] = [
  {
    q: "Is this TikTok transcript generator free, and does it run online?",
    a: (
      <>
        Yes on both counts. The TikTok transcript generator runs in the browser against the
        public audio of the video you link: nothing to install, and no account for the free tier
        of three transcripts per day, up to five minutes each, with TXT copy and download
        included. The{" "}
        <Link href="/tiktok-transcript-generator-alternatives" className="text-irislight">
          tool comparison
        </Link>{" "}
        sets these limits beside other options.
      </>
    ),
    aText:
      "Yes on both counts. The TikTok transcript generator runs in the browser against the public audio of the video you link: nothing to install, and no account for the free tier of three transcripts per day, up to five minutes each, with TXT copy and download included. The tool comparison sets these limits beside other options.",
  },
  {
    q: "Which links work with the TikTok transcript generator?",
    a: (
      <>
        Public videos in the standard tiktok.com/@creator/video/ format. Private accounts,
        deleted posts, and region-locked videos cannot be fetched, and the tool reports the
        failure rather than returning invented text.
      </>
    ),
    aText:
      "Public videos in the standard tiktok.com/@creator/video/ format. Private accounts, deleted posts, and region-locked videos cannot be fetched, and the tool reports the failure rather than returning invented text.",
  },
  {
    q: "Can I get subtitles from the same transcript?",
    a: (
      <>
        When transcription returns timed segments, the result can switch to a timestamped view,
        and clean SRT or VTT subtitle files unlock with a minute pack or Pro. Plain TXT copy and
        download stay free. The{" "}
        <Link href="/tiktok-subtitle-downloader" className="text-irislight">
          subtitle downloader workflow
        </Link>{" "}
        covers turning the same timing data into caption files.
      </>
    ),
    aText:
      "When transcription returns timed segments, the result can switch to a timestamped view, and clean SRT or VTT subtitle files unlock with a minute pack or Pro. Plain TXT copy and download stay free. The subtitle downloader workflow covers turning the same timing data into caption files.",
  },
  {
    q: "When is the script extractor a better fit?",
    a: (
      <>
        When the job is an audit rather than plain text. The{" "}
        <Link href="/tiktok-script-extractor" className="text-irislight">
          script extractor
        </Link>{" "}
        reviews the same transcript for its Hook, Problem, Solution, Proof, and CTA and ties
        every field to an evidence line, which suits ad review and hook study.
      </>
    ),
    aText:
      "When the job is an audit rather than plain text. The script extractor reviews the same transcript for its Hook, Problem, Solution, Proof, and CTA and ties every field to an evidence line, which suits ad review and hook study.",
  },
  {
    q: "How do I verify a quote against the video?",
    a: (
      <>
        Open the{" "}
        <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">
          timestamped transcript workflow
        </Link>
        , which pairs every spoken segment with its source time so you can check the wording and
        jump back to the exact moment before you publish or cite.
      </>
    ),
    aText:
      "Open the timestamped transcript workflow, which pairs every spoken segment with its source time so you can check the wording and jump back to the exact moment before you publish or cite.",
  },
];

// Illustrative plain-text sample for the example-output block. Fictional
// wording, no real creator, no fabricated metrics — this page is positioned on
// clean transcript notes, so the sample deliberately shows plain text without
// timestamps (the subtitle/translation page covers the timed formats).
const SAMPLE_TRANSCRIPT = `Transcript — plain text
Detected language: English

I used to lose the best customer questions after answering them.
Now I save one useful answer and turn it into a short product demo.
The question gives me the opening, and the answer gives me the steps.
I check the wording before sharing the clip with my team.`;

// JSON-LD mirrors only the copy visible on this page.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "ReelTranscript TikTok Transcript Generator",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web",
      url: `${SITE.url}${PATH}`,
      description: DESCRIPTION,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "ReelTranscript", item: SITE.url },
        { "@type": "ListItem", position: 2, name: TITLE, item: `${SITE.url}${PATH}` },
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

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL_URL },
  openGraph: {
    title: `${TITLE} | ReelTranscript`,
    description: DESCRIPTION,
    url: PATH,
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | ReelTranscript`,
    description: DESCRIPTION,
  },
};

export default function TikTokTranscriptGeneratorPage() {
  return (
    <>
      <Header />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <main id="top">
        {/* Hero — the working tool is the first screen. */}
        <section className="relative overflow-hidden px-6 pb-[72px] pt-[88px]">
          <div className="glow-hero" />
          <div className="relative z-10 mx-auto max-w-[1100px] text-center">
            <div className="mb-5 flex justify-center">
              <SectionLabel>Free &amp; Online</SectionLabel>
            </div>
            <h1 className="h-display mx-auto mb-4 max-w-[900px] text-[2rem] font-extrabold text-ink sm:text-[2.6rem] lg:text-[3.2rem]">
              TikTok Transcript <span className="text-irislight">Generator</span> — Free Online
            </h1>
            <p className="mx-auto mb-3 max-w-[620px] text-[13px] leading-[1.7] text-irislight">
              Paste a public TikTok link below — check the detected link before sending it for transcription.
            </p>
            <p className="mx-auto mb-8 max-w-[620px] text-[17px] leading-[1.7] text-muted">
              Paste a public TikTok link into this TikTok transcript generator and get editable
              transcript text in your browser — no sign-up, no install, TXT copy and download
              included.
            </p>
            <div className="mx-auto max-w-[960px]">
              {/* compact gives this page the seo_page analytics surface and skips
                  the device-local history list below the form. */}
              <TranscribeTool placeholder="https://www.tiktok.com/@creator/video/..." compact />
            </div>
            <p className="mt-4 text-[13px] text-muted">Free · No signup · Private</p>
          </div>
        </section>

        {/* Breadcrumb */}
        <div className="mx-auto max-w-[1100px] px-6 pb-5">
          <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
            <Link href="/" className="text-irislight">
              ReelTranscript
            </Link>
            <span className="mx-1.5">›</span>
            <span>{TITLE}</span>
          </nav>
        </div>

        <hr className="mx-6 border-none border-t border-linesub" />

        {/* Body copy — written fresh so no paragraph repeats the homepage, the
            alternatives comparison, or the blog tutorials. */}
        <section className="px-6 py-[72px]">
          <article className="legal-prose mx-auto max-w-[760px]">
            <p>
              This TikTok transcript generator — also usable as a TikTok transcript maker or a
              TikTok video-to-text tool — turns one public TikTok link into clean, editable
              transcript text. Paste the link above, generate the transcript, and copy or
              download it: free, no account required.
            </p>
            <p>
              If the job needs subtitle files rather than plain text, the{" "}
              <Link href="/tiktok-video-transcript-generator" className="text-irislight">TikTok video transcript generator</Link>{" "}
              explains timed export options. Availability depends on the returned timing and your plan.
            </p>
            <h2>How to generate a TikTok transcript in three steps</h2>
            <ol>
              <li>Copy the public URL of the TikTok video and paste it into the field above.</li>
              <li>
                Select <strong>Transcribe Now — Free</strong>. The generator fetches the public
                audio, auto-detects the language across 30+ supported languages, and returns the
                spoken words as editable text.
              </li>
              <li>
                Copy the transcript, download it as TXT, or switch to the timestamped view when
                the source provides segment timing.
              </li>
            </ol>

            <h2>What the TikTok transcript generator returns</h2>
            <p>
              This page is deliberately focused on plain-text transcript notes: the spoken words
              as clean, editable copy you can quote, study, or repurpose. The result includes:
            </p>
            <ul>
              <li>
                <strong>Editable text:</strong> clean transcript copy with TXT export, free on
                every result.
              </li>
              <li>
                <strong>Segment timing when available:</strong> switch views on the result; SRT
                and VTT subtitle exports unlock with a minute pack or Pro.
              </li>
              <li>
                <strong>Detected language:</strong> the result labels the language it recognized
                across 30+ supported languages.
              </li>
              <li>
                <strong>Private by default:</strong> only transcripts you choose to save are added to your Library.
              </li>
            </ul>

            <h2>What the plain-text output looks like</h2>
            <p>
              The block below is an illustrative sample of the output format — it is not a real
              creator&apos;s video and carries no performance claims. The generator returns the
              spoken words as editable plain text and labels the detected language; if a link
              cannot be fetched, it reports the failure instead of inventing text.
            </p>
            <div className="my-6 rounded-xl border border-line bg-surface p-5">
              <div className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-irislight">
                Example output · illustrative only
              </div>
              <pre className="whitespace-pre-wrap font-mono text-[13px] leading-6 text-body">
                {SAMPLE_TRANSCRIPT}
              </pre>
            </div>

            <h2>Practice with one public video</h2>
            <p>
              Walk the flow against the sample output above: paste the standard link of one public video
              (tiktok.com/@creator/video/...) into the field above, select Transcribe Now, and the tool fetches the
              public audio, auto-detects the language, and returns editable transcript text with the language labeled
              — ready to copy or download as TXT.
            </p>
            <p>
              Nothing to install and no sign-up along the way; when a link cannot be fetched, the tool reports the
              failure instead of inventing text. What a real result looks like depends on the video you submit —
              length, segmenting, and the language label all vary with the source.
            </p>

            <h2>Two checks before you quote a TikTok</h2>
            <p>
              Transcript text is worth a manual pass before you publish or quote it. On samples like this one, two useful checks are:
            </p>
            <ul>
              <li>
                <strong>Proper nouns:</strong> brand names, people, and places often come back as common homophone
                spellings; correct them against on-screen captions or the creator&apos;s profile.
              </li>
              <li>
                <strong>Numbers and units:</strong> digits, dates, and amounts get clipped or merged at fast speech;
                check them against context and the visuals before they go into your copy.
              </li>
            </ul>
            <p>
              Fixes touch wording only, never the time order. To check a quote line by line against its time point,
              use the timestamped transcript workflow.
            </p>

            <h2>Accuracy limits: music, accents, fast speech</h2>
            <p>
              Transcription quality depends on the audio itself. Over loud music, sentences that overlap the backing
              track lose or smear words more easily. Regional pronunciations, rare words and
              slang are likelier to come out wrong. Fast speech can glue short words together or swallow them. With
              all three kinds of material, treat the output as a draft: quotes, figures, and proper nouns go back to
              the original video for confirmation before you use them.
            </p>

            <h2>What to check in a multilingual TikTok</h2>
            <p>
              The tool detects the language from the start of the audio, with no manual selection, and labels the
              recognized language (Detected language) on the result. When one video mixes two languages, the result
              usually follows the more dominant one. If the detected language is wrong, the opening of the audio is
              often music or non-speech — try a video with more speech up front to verify.
            </p>

            <h2>Free vs Pro limits</h2>
            <p>
              The free tier covers a daily habit with no account. Pro removes the daily cap for
              recurring work, and a one-time 200-minute pack covers occasional subtitle exports
              without a subscription.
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
              Pro is $8/month or $59/year. Pro transcripts and minutes reset each UTC month, and
              the earlier of the two limits applies.
            </p>

            <h2>Privacy and security</h2>
            <ul>
              <li>
                The generator reads the public audio of the link you paste during your browser
                session. Nothing is installed, and no microphone or file access is used.
              </li>
              <li>
                Cloud providers process media temporarily to transcribe the speech.
              </li>
              <li>
                You choose which transcripts to save to your Library.
              </li>
              <li>
                We record usage and billing details. Visit analytics depend on region and privacy preferences.
              </li>
            </ul>
            <p>
              The full data-handling details live in the{" "}
              <Link href="/privacy" className="text-irislight">
                Privacy Policy
              </Link>
              .
            </p>

            <h2>Proofread a TikTok transcript against the original sound</h2>
        <p>A TikTok transcript is easiest to check while the sound is still familiar. Keep the original tab open beside your text. Read the first paragraph once without the video. Mark any phrase that seems to change topics unexpectedly, repeat a word or switch from one person to another. Then listen to just those passages with a little sound on either side. That gives you enough context to hear a missing word without starting the whole video again.</p>
        <p>For a practice exercise, imagine a creator saying “I tested fifteen pens on this paper, and only four bled through.” A rough transcript might replace fifteen with fifty. Both sentences make sense. Look for a shot of the group, a label on the box or a second mention of the total. If the picture shows just four damaged pages, that supports the failure count but tells you nothing about the starting number. Flag the denominator until you can verify it. A polished sentence can still be a poor source for a calculation.</p>
        <p>Check names with the same care. A creator may refer to a brand by a nickname while the label uses a longer spelling. Keep the nickname in a direct quote. Add the full name in your research notes, with a link to the source if you have one. When the speaker spells out a discount code, compare each letter to the displayed code. Spoken “oh” can refer to the letter O or the digit zero. Leave the code out of published copy if you cannot establish which one was intended.</p>
        <h2>Separate original speech from reused audio</h2>
        <p>A short video may include an opening clip from someone else, followed by commentary from the account that posted it. The transcript follows the sound in sequence. It cannot establish who owns each sentence. Watch for a change in microphone quality, a new face or a visible cut. Note the transition in a working copy. For a stitched reaction, label the opening quotation separately from the response so you do not attribute the argument to its critic.</p>
        <p>If a demonstration uses a voiceover, decide whether your project needs the narration, the instructions printed in the picture or both. Keep a column for each in your own notes. A creator might say “use the smaller size” as a diagram highlights a particular dimension. The speech is accurate even when the dimension is absent from the transcript. Document the visible measurement separately and retain the moment it appears.</p>
        <h2>Test the phone share workflow</h2>
        <p>Try pasting the full message from the share menu. A recognized short TikTok URL should produce a single address preview. Check the identifier before you send it. If the message contains several clips, remove all but one or use the <Link href="/tiktok-link-checker">share link cleaner</Link> to inspect the list. When the source is actually an Instagram Reel, follow the Instagram link in the form and paste the original address there. Simply replacing the site name in the URL would point to a different resource.</p>
        <p>A recognized address can still lead to a removed video. If the link fails, check whether it plays without the permissions of your own account. Ask the owner for a copy you can use when access is limited. If the public video loads but the transcript contains very little, listen for speech under the music and check whether most information was delivered through on-screen cards. A different source recording might help with the former. For the latter, review the picture directly.</p>
        <h2>Keep a raw copy and a publication copy</h2>
        <p>Download the plain text first. Save one copy as the record of what the tool returned, then make a separate version for editing. Remove repeated filler only if the intended use permits it. For a research quotation, preserve the wording and mark omissions according to the requirements of your project. For a production brief, you might instead group each instruction with the shot that illustrates it. Give the two files distinct names so a teammate can tell which one to quote.</p>
        <p>If a timed export is available, check its timing before shortening any text. A line can look crowded because it contains a long product name, or because it is spoken very quickly. The <Link href="/subtitle-line-breaker">subtitle line breaker</Link> helps with line length and keeps the time range intact. The <Link href="/subtitle-reading-speed">CPS calculator</Link> measures how much time the viewer has for the same words. After any manual changes, play the edited version next to the original and check that numbers, names and qualifications survived the edit.</p>
        <h2>Where to take the transcript next</h2>
            <p>This page produces the transcript itself. The companion workflows build on the same text:</p>
            <ul>
              <li>
                <Link href="/tiktok-video-to-text-converter" className="text-irislight">TikTok Video to Text Converter</Link>{" "}
                approaches the same job as a video-to-text conversion: paste a public link and
                convert the video — or just its audio — into editable text.
              </li>
              <li>
                <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">TikTok Transcript with Timestamps</Link>{" "}
                keeps every spoken segment beside its source time, so quotes and claims stay
                anchored to the moment they were said.
              </li>
              <li>
                <Link href="/tiktok-script-extractor" className="text-irislight">TikTok Script Extractor</Link>{" "}
                reviews the Hook, Problem, Solution, Proof, and CTA of the same video against
                transcript evidence.
              </li>
              <li>
                Need the timed captions as files? The <Link href="/tiktok-subtitle-downloader" className="text-irislight">tiktok subtitle download</Link>{" "}
                workflow turns the same timing data into SRT, VTT, or TXT caption files.
              </li>
              <li>
                <Link href="/tiktok-transcript-extractor" className="text-irislight">TikTok Transcript Extractor</Link>{" "}
                pulls the spoken words out of the same public link as clean, editable text with a
                free online workflow.
              </li>
              <li>
                <Link href="/tiktok-transcript-generator-alternatives" className="text-irislight">TikTok Transcript Tool Comparison</Link>{" "}
                compares free limits, pricing models, and exports if you are evaluating workflows.
              </li>
              <li>
                <Link href="/tiktok-video-transcript-generator" className="text-irislight">TikTok Video Transcript Generator</Link>{" "}
                exports the same spoken words as translated SRT, bilingual SRT, or WebVTT when the
                job needs subtitle files.
              </li>
              <li>
                Starting from an audio file instead? The <Link href="/tools/mp3-to-text" className="text-irislight">mp3 to text</Link>{" "}
                workflow transcribes an uploaded MP3 directly in the browser.
              </li>
              <li>
                The <Link href="/guides/real-tiktok-transcript" className="text-irislight">real TikTok transcript guide</Link>{" "}
                shows two quick checks that a generated transcript is faithful to the audio and
                complete before you quote it.
              </li>
              <li>
                Auto-captions guessing the wrong words? The <Link href="/real-transcript" className="text-irislight">real TikTok transcript</Link>{" "}
                workflow returns the actual spoken words of a video as text you can copy and use
                right away.
              </li>
              <li>
                Working with Russian speech? The <Link href="/translate-tiktok-from-russian" className="text-irislight">Translate Russian TikTok to English</Link>{" "}
                workflow adds an English translation aligned to the same timestamps.
              </li>
            </ul>

            <h2>Frequently asked questions</h2>
            {FAQ.map((item) => (
              <div key={item.q}>
                <h3>{item.q}</h3>
                <p>{item.a}</p>
              </div>
            ))}
          </article>
        </section>
      </main>
      <Footer />
    </>
  );
}
