import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { TranscribeTool } from "@/components/TranscribeTool";
import { safeJsonLd } from "@/lib/json-ld";
import { SITE, PUBLIC_FEATURES } from "@/lib/site";
import { CANONICAL_HOST } from "@/lib/canonical-host";
import { SEARCH_INTENTS } from "@/lib/search-intents";

// Standalone tool page for the "tiktok video to text converter" query and its
// variants ("video to text", "tiktok audio to text converter"). GSC showed the
// query with no page to land on, so this page mounts the same TranscribeTool as
// the sibling generator pages; body copy is written fresh so it does not repeat
// the homepage, /tiktok-transcript-generator, or
// /tiktok-video-transcript-generator.
const { owner: PATH, title: TITLE, description: DESCRIPTION } = SEARCH_INTENTS.videoToText;

// Self-referencing canonical pinned to the production host.
const CANONICAL_URL = `https://${CANONICAL_HOST}${PATH}`;

// Illustrative plain-text sample for the example-output block: invented lines
// from a fictional plant-care video, shown only to demonstrate the output
// format. Not a real creator, no performance or accuracy claims.
const SAMPLE_TEXT = `Converted text — plain
Detected language: English

Water it less often than you think — that is the whole secret.
Check the top two centimeters of soil before every watering.
Bright, indirect light keeps the leaves from yellowing.
When in doubt, let the plant tell you: droopy leaves mean thirsty.`;

// Page-local FAQ. The plain-text `a` mirrors the visible answer and feeds the
// FAQPage JSON-LD; `aJsx` renders the same answer with in-page workflow links.
type Faq = { q: string; a: string; aJsx?: ReactNode };
const FAQ: Faq[] = [
  {
    q: "Is this TikTok video to text converter free?",
    a: "Yes. The free tier covers three conversions a day — videos up to five minutes — with no account required. Copying and downloading the text as TXT stays free on every result; timed SRT/VTT subtitle exports unlock with a minute pack or Pro. The TikTok transcript tool comparison sets these limits beside other options.",
    aJsx: (
      <>
        Yes. The free tier covers three conversions a day — videos up to five minutes — with no
        account required. Copying and downloading the text as TXT stays free on every result;
        timed SRT/VTT subtitle exports unlock with a minute pack or Pro. The{" "}
        <Link href="/tiktok-transcript-generator-alternatives" className="text-irislight">
          TikTok transcript tool comparison
        </Link>{" "}
        sets these limits beside other options.
      </>
    ),
  },
  {
    q: "Does it also work as a TikTok audio to text converter?",
    a: "Yes — that is the same conversion under a different name. The text is produced from the spoken audio of the public TikTok you link, so video-to-text and audio-to-text return the same transcript. To convert an audio or video file stored on your own device instead, the MP3 to Text tool handles upload-based transcription.",
    aJsx: (
      <>
        Yes — that is the same conversion under a different name. The text is produced from the
        spoken audio of the public TikTok you link, so video-to-text and audio-to-text return the
        same transcript. To convert an audio or video file stored on your own device instead, the{" "}
        <Link href="/tools/mp3-to-text" className="text-irislight">
          MP3 to Text
        </Link>{" "}
        tool handles upload-based transcription.
      </>
    ),
  },
  {
    q: "Is the converted text the same as TikTok's on-screen captions?",
    a: "No. The converter produces an editable draft from the spoken audio. It does not read text overlays or captions baked into the image, and it can miss words when the speech is hard to hear.",
  },
  {
    q: "Which TikTok links can be converted?",
    a: "Public posts in the standard tiktok.com/@creator/video/ format. Private accounts, deleted posts, and region-locked videos cannot be fetched, and the tool reports the failure instead of returning invented text.",
  },
  {
    q: "Can I get timestamps or subtitle files from the converted text?",
    a: "When the transcription returns timed segments, the result can switch to a timestamped view, and clean SRT or VTT subtitle files unlock with a minute pack or Pro. The TikTok Transcript with Timestamps workflow pairs every spoken line with its source time so quotes can be checked against the moment they were said.",
    aJsx: (
      <>
        When the transcription returns timed segments, the result can switch to a timestamped
        view, and clean SRT or VTT subtitle files unlock with a minute pack or Pro. The{" "}
        <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">
          TikTok Transcript with Timestamps
        </Link>{" "}
        workflow pairs every spoken line with its source time so quotes can be checked against
        the moment they were said.
      </>
    ),
  },
  {
    q: "How accurate is the video-to-text conversion?",
    a: "Clear, single-speaker audio converts well. Music beds, overlapping speakers, heavy accents, and slang reduce accuracy, so review names, numbers, and quotes against the video before publishing or citing the text.",
  },
  {
    q: "Can I open the converted text in Word or Google Docs?",
    a: "Yes. Paste the copied text into a document or open the TXT file in a compatible editor. TXT carries the words and line breaks, not video timing or document styles. Add headings or bullets in the document and keep the source link alongside the text.",
  },
  {
    q: "What if the instruction I need is only shown on screen?",
    a: "The audio conversion will not include it. If you have permission to reuse it, add the on-screen information manually and label it separately so readers do not mistake it for something the speaker said.",
  },
];

// JSON-LD mirrors only the copy visible on this page.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "ReelTranscript TikTok Video to Text Converter",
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
        acceptedAnswer: { "@type": "Answer", text: item.a },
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

export default function TikTokVideoToTextConverterPage() {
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
              TikTok Video to Text <span className="text-irislight">Converter</span> — Free Online
            </h1>
            <p className="mx-auto mb-8 max-w-[620px] text-[17px] leading-[1.7] text-muted">
              Turn speech in a public TikTok video into editable text for a document, brief, or
              set of notes. Copy the result or download TXT; no sign-up is needed to start.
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
            sibling generator pages, or the blog tutorials. */}
        <section className="px-6 py-[72px]">
          <article className="legal-prose mx-auto max-w-[760px]">
            <p>
              Use this converter when a video is the source but a document is the deliverable.
              The result is an editable speech draft, not a summary of what happens on screen.
              Keep that distinction when you turn a tutorial into instructions or an interview into notes.
            </p>

            <h2>How to convert a TikTok video to text in three steps</h2>
            <ol>
              <li>
                Copy the link to the individual public TikTok and paste it into the field above.
                Keep the URL with your notes so you can reopen the source later.
              </li>
              <li>
                Select <strong>Transcribe Now — Free</strong> and read the draft in plain text.
                Check that the result contains the passage your document needs.
              </li>
              <li>
                Copy the relevant passage for a quick note, or download TXT to keep an unformatted
                source copy. Edit a separate version when you need to reorganize the wording.
              </li>
            </ol>

            <h2>What the video-to-text conversion returns</h2>
            <ul>
              <li>
                <strong>Editable text:</strong> the spoken words as clean copy, free to copy or
                download as TXT on every result.
              </li>
              <li>
                <strong>Detected language:</strong> the result labels the language it recognized,
                from 30+ supported languages.
              </li>
              <li>
                <strong>Segment timing when available:</strong> switch views on the result to read
                each spoken segment beside its source time; SRT and VTT subtitle exports unlock
                with a minute pack or Pro.
              </li>
              <li>
                <strong>Private by default:</strong> the converted text stays on your device
                unless you choose to save it to your Library.
              </li>
            </ul>
            <p>
              The converter transcribes speech only. On-screen captions, stickers, text overlays,
              and comments are not part of the output, and background music is not written out as
              lyrics.
            </p>

            <h2>What the converted text looks like</h2>
            <p>
              The block below is an illustrative sample of the output format — invented lines from
              a fictional video, not a real creator&apos;s post and not a promise of recognition
              quality. If a link cannot be fetched, the converter reports the failure instead of
              inventing text.
            </p>
            <div className="my-6 rounded-xl border border-line bg-surface p-5">
              <div className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-irislight">
                Example output · illustrative only
              </div>
              <pre className="whitespace-pre-wrap font-mono text-[13px] leading-6 text-body">
                {SAMPLE_TEXT}
              </pre>
            </div>

            <h2>Worked example: turn a video into a usable checklist</h2>
            <p>
              For the fictional plant-care clip above, keep the TXT as a source copy and make a
              separate checklist: check the top two centimeters of soil, then choose a spot with
              bright, indirect light. Those are rewritten instructions, not direct quotes. If the
              video also shows a plant name on screen, add it as a separate observation rather
              than silently inserting it into the transcript.
            </p>
            <ul>
              <li><strong>Research notes:</strong> keep the exact passage beside the source URL, then put your interpretation in a separate field.</li>
              <li><strong>Writing drafts:</strong> group related points under headings; keep the original TXT so you can check whether an edit changed the meaning.</li>
              <li><strong>Team handoffs:</strong> paste the reviewed excerpt into the brief and link back to the clip so a teammate can verify it.</li>
            </ul>

            <h2>When the text is not what you expected</h2>
            <p>
              An empty draft on a music-only clip usually means there was no spoken instruction
              to convert. If a file is needed for playback rather than for reading, use the
              <Link href="/tiktok-subtitle-downloader" className="text-irislight"> subtitle downloader</Link>
              {" "}and check that timing is available. If the source is a file on your device, use
              the <Link href="/tools/audio-extractor" className="text-irislight">audio extractor</Link>
              {" "}first, then transcribe the audio with <Link href="/tools/mp3-to-text" className="text-irislight">MP3 to Text</Link>.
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
                      Video-to-text conversions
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
                The converter reads the public audio of the link you paste while your browser
                session runs. Nothing is installed, and no microphone or file access is used.
              </li>
              <li>
                Fetched audio is kept only temporarily: ownership checks and a 30-minute
                time-to-live delete it, and a one-day bucket lifecycle rule acts as a backstop.
              </li>
              <li>
                The converted text stays on your device unless you explicitly save it to your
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

            <h2>Where to take the converted text next</h2>
            <p>
              If you do not need to rework the result into a document, use the
              {" "}<Link href="/tiktok-transcript" className="text-irislight">TikTok transcript reader</Link>
              {" "}to get the spoken text and copy the passage you want.
            </p>
            <ul>
              <li>
                Use the <Link href="/tiktok-transcript-generator" className="text-irislight">TikTok Transcript Generator</Link>{" "}
                when you need to diagnose a failed run or check the draft against the audio before editing it.
              </li>
              <li>
                <Link href="/tiktok-video-transcript-generator" className="text-irislight">TikTok Video Transcript Generator</Link>{" "}
                exports the same spoken words as translated SRT, bilingual SRT, or WebVTT when the
                job needs subtitle files.
              </li>
              <li>
                <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">TikTok Transcript with Timestamps</Link>{" "}
                keeps every spoken segment beside its source time, so quotes stay anchored to the
                moment they were said.
              </li>
              <li>
                <Link href="/tiktok-subtitle-downloader" className="text-irislight">TikTok Subtitle Downloader</Link>{" "}
                turns timed segments into editable SRT, VTT, or TXT caption files for editors and
                players.
              </li>
              <li>
                The <Link href="/use-cases/tiktok-video-to-text" className="text-irislight">TikTok video-to-text workflow guide</Link>{" "}
                covers what to do with the text afterwards — research, repurposing, and ad review.
              </li>
              {PUBLIC_FEATURES.translator ? (
                <li>
                  Working with Russian speech? The{" "}
                  <Link href="/translate-tiktok-from-russian" className="text-irislight">Translate Russian TikTok to English</Link>{" "}
                  workflow adds an English translation aligned to the same timestamps.
                </li>
              ) : null}
            </ul>

            <h2>Frequently asked questions</h2>
            {FAQ.map((item) => (
              <div key={item.q}>
                <h3>{item.q}</h3>
                {item.aJsx ?? <p>{item.a}</p>}
              </div>
            ))}
          </article>
        </section>
      </main>
      <Footer />
    </>
  );
}
