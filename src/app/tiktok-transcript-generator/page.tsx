import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { TranscribeTool } from "@/components/TranscribeTool";
import { safeJsonLd } from "@/lib/json-ld";
import { SITE } from "@/lib/site";
import { CANONICAL_HOST } from "@/lib/canonical-host";
import { SEARCH_INTENTS } from "@/lib/search-intents";

// Standalone tool page for the "tiktok transcript generator" query. The reused
// TranscribeTool is the first screen; body copy is written fresh so it does not
// repeat the homepage product page, /tiktok-transcript-generator-alternatives,
// or the blog tutorials.
const { owner: PATH, title: TITLE, description: DESCRIPTION } = SEARCH_INTENTS.generatorWorkflow;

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
  ...[
    {
      q: "Should I regenerate a transcript that misheard a name?",
      a: "Not for a single mistake. Replay the line at its source time if timing is available, then correct the confirmed spelling in your working copy. A repeat run on the same noisy audio may make the same mistake; if you have permission and a clearer recording, use that instead.",
    },
    {
      q: "Why did a public video return fewer lines than I expected?",
      a: "Check whether speech continues where the draft stops. A pause or a music-only section needs no transcript line, but overlapping speech or a loud soundtrack can hide words. Mark words you cannot verify as unclear rather than filling them in from context.",
    },
  ].map(({ q, a }) => ({ q, a, aText: a })),
];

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
            <p className="mx-auto mb-8 max-w-[620px] text-[17px] leading-[1.7] text-muted">
              Generate a transcript from a public TikTok link, then check the lines you plan to
              publish or cite. Start free without signing up; TXT copy and download are included.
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
              A TikTok transcript generator gives you a first draft from the spoken audio. Use
              this workflow when you need to check not just whether the tool returned text, but
              whether it got the details right. If you just want to read or copy the words from
              one clip, open the <Link href="/tiktok-transcript" className="text-irislight">TikTok transcript tool</Link>.
            </p>
            <h2>How to generate a TikTok transcript in three steps</h2>
            <ol>
              <li>Use Share → Copy link on the individual public video. Play the original once before submitting so you know where speech starts and ends.</li>
              <li>Select <strong>Transcribe Now — Free</strong>. Check the detected language against what you hear and scan the opening and closing lines before relying on the draft.</li>
              <li>When timed segments are available, use them to locate doubtful lines. Compare the exact wording with the audio, then copy or download the reviewed text as TXT.</li>
            </ol>

            <h2>What the TikTok transcript generator returns</h2>
            <p>
              Check the language label and the draft against the original. Segment times, when
              available, help you locate a phrase; they do not certify that the words are correct.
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
                <strong>Private by default:</strong> the transcript stays on your device unless
                you choose to save it to your Library.
              </li>
            </ul>

            <h2>Worked example: check the line that changes the meaning</h2>
            <p>
              In a fictional product demo, the draft reads “Bake for fifty minutes” at 00:18.
              Replay the instruction: if the speaker says “fifteen,” correct the number before
              sharing the transcript. Then check the temperatures and other durations in that
              clip. One wrong number matters more than several awkward commas. If the word is
              still unclear after replaying it, flag it instead of guessing.
            </p>

            <h2>Diagnose a failed or incomplete run</h2>
            <ul>
              <li><strong>No result:</strong> open the link in a signed-out browser to check that it points to a playable, public video rather than a profile or a restricted post.</li>
              <li><strong>Missing lines:</strong> replay the gap to distinguish a pause from unrecognized speech. If you own the clip, start from a cleaner version without the music bed where possible.</li>
              <li><strong>No timestamps:</strong> review the plain result while playing the source. Do not infer timecodes from line breaks or export it as if it were a timed track.</li>
            </ul>
            <p>
              If you are evaluating the service itself, our <Link href="/reeltranscript-review" className="text-irislight">first-party ReelTranscript review</Link> explains what to test and when the free plan may be enough.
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
                Fetched audio is stored only temporarily: ownership checks plus a 30-minute
                time-to-live delete it, and a one-day bucket lifecycle rule acts as a backstop.
              </li>
              <li>
                Your transcript stays on your device unless you explicitly save it to your
                Library.
              </li>
              <li>
                Operational metrics are daily aggregate counters only — they never store a URL,
                transcript text, account id, email, or raw IP address.
              </li>
            </ul>
            <p>
              The full data-handling details live in the{" "}
              <Link href="/privacy" className="text-irislight">
                Privacy Policy
              </Link>
              .
            </p>

            <h2>Where to take the transcript next</h2>
            <p>This page produces the transcript itself. The companion workflows build on the same text:</p>
            <ul>
              <li>
                <Link href="/tiktok-video-to-text-converter" className="text-irislight">TikTok Video to Text Converter</Link>{" "}
                shows how to turn the editable output into notes, briefs, or a writing draft.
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
                The <Link href="/guides/real-tiktok-transcript" className="text-irislight">real TikTok transcript guide</Link>{" "}
                shows two quick checks that a generated transcript is faithful to the audio and
                complete before you quote it.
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
