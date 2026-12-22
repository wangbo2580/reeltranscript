import type { Metadata } from "next";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { TrackedLink } from "@/components/TrackedLink";
import { safeJsonLd } from "@/lib/json-ld";
import { SEARCH_INTENTS } from "@/lib/search-intents";
import { PRICING, SITE } from "@/lib/site";

const searchIntent = SEARCH_INTENTS.scriptExtractor;
const title = `TikTok to Script — ${searchIntent.label}`;
const description =
  "Turn a public TikTok link into an editable spoken script. Review the words against the original video with timestamps when available, then edit and download TXT.";

// TT-06 in operations/benchmark/2026-08-01-sample-manifest.json.
// The benchmark recorded HTTP 429 and missing_manual_review, not a transcript.
// This URL is a practice source only. Do not attach illustrative lines to it.
const practiceSource = "https://www.tiktok.com/@tiktok/video/7424648048074181931";

const FAQ = [
  {
    q: "Does this write a new script?",
    a: "No. It transcribes the speech in an existing video. The structure labels are suggestions, not part of the spoken script.",
  },
  {
    q: "What if there are no timestamps?",
    a: "You can still edit and download the text. Replay the original to check any lines you plan to quote.",
  },
  {
    q: "Can I edit the script before downloading?",
    a: "Yes. Choose Edit & search to correct wording inline, save the draft, then use Download .txt to take your revised script with you as a plain text file.",
  },
  {
    q: "Which links work?",
    a: "Links to public individual TikTok posts. Private, deleted, restricted or region-locked videos cannot be fetched, and the tool fails cleanly when the source is unreachable.",
  },
  {
    q: "Does it capture on-screen captions?",
    a: "No. The extractor transcribes the spoken audio only. Text printed on the screen — captions, stickers, overlays — is not part of the result.",
  },
];

// Supplementary FAQ — rendered as its own section below the primary FAQ and
// merged into the FAQPage JSON-LD so the schema matches the visible page.
const SUPPLEMENTARY_FAQ = [
  {
    q: "What should I do when a link fails?",
    a: "Check that the post is public and still online, then paste the link again. Private, deleted, restricted or region-locked videos cannot be fetched, so a clean failure on those links is expected rather than a bug.",
  },
  {
    q: "Where do the structure labels come from?",
    a: "They are rule-based suggestions layered on top of the transcript, not extra text read from the audio. You can ignore them entirely; the spoken words in the draft are the transcription itself.",
  },
  {
    q: "Can I quote the creator's words directly?",
    a: "Only with care. Verify the exact wording against the timestamped playback, keep the source link attached, and respect the creator's rights before quoting their script anywhere public.",
  },
  {
    q: "Why replay the original video if I already have the text?",
    a: "The transcript can miss names, numbers and emphasis, and it never captures tone. Replaying each line you plan to rely on is the only check that catches those gaps.",
  },
];

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: searchIntent.owner },
  openGraph: { title, description, url: searchIntent.owner },
  twitter: { card: "summary_large_image", title, description },
};

export default function TikTokScriptExtractorPage() {
  const freePlan = PRICING.find((plan) => plan.id === "free");
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "ReelTranscript TikTok Script Extractor",
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web",
        url: `${SITE.url}${searchIntent.owner}`,
        description,
        offers: freePlan
          ? { "@type": "Offer", price: freePlan.price.replace(/^\$/, ""), priceCurrency: "USD" }
          : undefined,
        featureList: [
          "Extract the spoken script from a public TikTok URL",
          "Edit the transcript and download TXT",
          "Review Hook, Problem, Solution, Proof, and CTA against transcript evidence",
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: [...FAQ, ...SUPPLEMENTARY_FAQ].map(({ q, a }) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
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
        h1="TikTok to Script"
        h1Accent="Converter"
        subhead="Paste a public TikTok link into the script extractor to get the spoken words as editable text, with timestamps when available, then edit and download TXT."
        placeholder="https://www.tiktok.com/@creator/video/..."
        platform="TikTok"
        currentSlug={searchIntent.owner}
        toolMode="script"
        defaultViewMode="timestamped"
      >
        <p>Need the creator’s description too?{" "}
          <TrackedLink href="/tiktok-caption-extractor" eventName="caption_comparison_open">Compare it with the spoken script</TrackedLink>.
        </p>
        <h2>From a video link to a script you can use</h2>
        <ol>
          <li>
            <strong>Copy the video link.</strong> On a public TikTok, choose Share → Copy link.
            Paste the link to the individual post, not the creator&apos;s profile.
          </li>
          <li>
            <strong>Select Extract Script.</strong> Read the editable transcript below the structure
            draft. It follows the audio, not the text printed on the screen.
          </li>
          <li>
            <strong>Check the wording.</strong> When timing is available, select a timestamp in the
            draft to highlight its transcript line. Open the Source link and replay that moment,
            especially for names, numbers and quotations.
          </li>
          <li>
            <strong>Make your edits.</strong> Choose Edit &amp; search, correct the wording and save
            the draft. Use Download .txt beside the editor to take your revised script with you.
          </li>
        </ol>

        <h2>Check the script against the original TikTok</h2>
        <figure className="my-5 rounded-xl border border-line bg-surface p-4 sm:p-6">
          <figcaption className="mb-4">
            <span className="block text-xs font-bold uppercase tracking-[0.07em] text-muted">
              Practice source · @tiktok
            </span>
            <a
              href={practiceSource}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block font-semibold underline-offset-4"
            >
              Open the original video on TikTok
            </a>
          </figcaption>
          <p>
            To review this post, copy its link into the extractor. When a timed transcript is
            available, compare each line with the audio before accepting its draft label.
          </p>
          <dl className="grid gap-4 border-y border-line py-4 sm:grid-cols-[1fr_1.5fr_1.5fr]">
            <div>
              <dt className="text-sm font-semibold text-irislight">Time</dt>
              <dd className="mt-1 text-sm leading-6 text-body">
                Use the segment start to find the line in the original video.
              </dd>
            </div>
            <div>
              <dt className="text-sm font-semibold text-irislight">Spoken words</dt>
              <dd className="mt-1 text-sm leading-6 text-body">
                Keep the words you hear separate from any paraphrase or editing notes.
              </dd>
            </div>
            <div>
              <dt className="text-sm font-semibold text-irislight">Structure · editorial analysis</dt>
              <dd className="mt-1 text-sm leading-6 text-body">
                Decide whether the line supports a hook, problem, solution, proof or call to action.
              </dd>
            </div>
          </dl>
          <h3>Does a claim count as proof?</h3>
          <p>
            <strong>Proof: Not found.</strong> There is no timed transcript or playback review on
            file for this post, so there is no specific line we can cite as proof. This does not
            mean the video contains none.
          </p>
          <p>
            When reviewing a result, listen for what the speaker actually observed or tested.
            A promise about what a method will do is not evidence that it worked. If the wording
            is unclear, leave the label unresolved.
          </p>
        </figure>

        <h2>A real video example</h2>
        <p>
          The practice link above is a real public post from the @tiktok account. Copy the link,
          paste it into the extractor at the top of this page, and select{" "}
          <strong>Extract Script</strong>. What you get depends on whether a timed transcript is
          available for that post:
        </p>
        <ul>
          <li>
            <strong>With timing:</strong> every spoken line arrives with its start timestamp, so
            you can jump straight back to that moment in the audio.
          </li>
          <li>
            <strong>Without timing:</strong> you still get the editable spoken text and the TXT
            download, and you check wording by replaying the video in full.
          </li>
        </ul>
        <p>
          A timed result looks like this — the lines below illustrate the format only and are not
          this post&apos;s words:
        </p>
        <pre className="overflow-x-auto rounded-lg border border-linesub bg-canvas p-3 text-sm">
{`00:00  First spoken line of the video
00:06  Second spoken line of the video
00:13  Third spoken line of the video`}
        </pre>

        <h2>Check timestamps against playback</h2>
        <p>
          When timing is available, select a timestamp to highlight its transcript line, open the
          Source link, and replay that exact moment. This is the fastest way to catch the errors
          that matter most:
        </p>
        <ul>
          <li>
            <strong>Names.</strong> Homophones and uncommon spellings are frequent transcription
            misses.
          </li>
          <li>
            <strong>Numbers.</strong> Confirm prices, dates and quantities against the audio.
          </li>
          <li>
            <strong>Quotations.</strong> If you plan to quote the creator, verify the exact
            wording before publishing.
          </li>
        </ul>
        <p>
          If a line still looks wrong after replaying, correct it with Edit &amp; search rather
          than deleting it silently — the timestamp stays useful even when the draft wording is
          off.
        </p>

        <h2>Structure labels are your call</h2>
        <p>
          The Hook, Problem, Solution, Proof and CTA labels in the draft are rule-based
          suggestions, not facts read off the audio. A line can plausibly fill two roles, and a
          short video may skip a role entirely. Keep a label only when you can point to the
          timestamp that supports it; when the audio does not settle it, leave the label
          unresolved instead of guessing.
        </p>

        <h2>Transcript generator or script extractor?</h2>
        <p>
          Use the transcript generator when you only need the spoken words, timestamps and a text
          download. The script extractor also helps you inspect how a video moves from its opening
          line to evidence and a call to action.
        </p>
        <p>
          In practice the two tools split the work: the transcript answers what was said, while
          the script draft shows how the speech is organized. When you need clean text or subtitle
          files, start with the transcript generator. When you are studying how a creator opens,
          argues and closes, run the extractor and keep the structure draft beside the transcript.
        </p>
        <div className="not-prose grid gap-3 sm:grid-cols-2" aria-label="Choose a TikTok workflow">
          <TrackedLink
            href="/"
            eventName="workflow_path_click"
            eventProps={{
              source_page: "/tiktok-script-extractor",
              destination: "/",
              intent: "transcript_only",
              placement: "script_extractor_intent_split",
            }}
            className="rounded-xl border border-line bg-canvas/40 p-4 transition-colors hover:border-iris"
          >
            <span className="block text-sm font-semibold text-ink">I only need the transcript</span>
            <span className="mt-1 block text-xs leading-5 text-muted">
              Generate text and timestamps from a public TikTok URL.
            </span>
          </TrackedLink>
          <div className="rounded-xl border border-iris/40 bg-iris/[0.08] p-4">
            <span className="block text-sm font-semibold text-ink">I want an evidence-linked audit</span>
            <span className="mt-1 block text-xs leading-5 text-muted">
              Keep the transcript visible while reviewing every message field and its source timestamp.
            </span>
          </div>
        </div>

        <h2>Built for the review step after discovery</h2>
        <ul>
          <li>Bring the shortlist you already found in feeds, libraries, or client research</li>
          <li>Compare up to 3 public videos free, or 10 per Pro campaign audit</li>
          <li>Export reviewed fields, evidence timestamps, gaps, and failed sources</li>
          <li>Keep the source URL attached so every handoff remains reviewable</li>
        </ul>

        <h2>Use the draft responsibly</h2>
        <p>
          Structure extraction is a starting point, not a claim that a script caused a video to
          perform. Review the source, adapt the idea in your own voice, and respect the creator&apos;s
          rights instead of copying their words.
        </p>

        <h2>Frequently asked questions</h2>
        {FAQ.map(({ q, a }) => (
          <div key={q}>
            <h3>{q}</h3>
            <p>{a}</p>
          </div>
        ))}

        <h2>More frequently asked questions</h2>
        {SUPPLEMENTARY_FAQ.map(({ q, a }) => (
          <div key={q}>
            <h3>{q}</h3>
            <p>{a}</p>
          </div>
        ))}
        <div className="mt-8 border-t border-line pt-6 text-center">
          <a
            href="#transcript-tool"
            className="inline-flex min-h-12 items-center justify-center rounded-lg border border-iris/50 bg-iris/[0.12] px-6 py-3 font-semibold underline-offset-4 transition-colors hover:border-irislight"
          >
            Back to the TikTok script extractor
          </a>
        </div>
      </SeoLanding>
    </>
  );
}
