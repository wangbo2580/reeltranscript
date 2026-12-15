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
        mainEntity: FAQ.map(({ q, a }) => ({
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
        subhead="Paste a public video link into the TikTok script extractor to get the spoken words as editable text, with timestamps when available."
        placeholder="https://www.tiktok.com/@creator/video/..."
        platform="TikTok"
        currentSlug={searchIntent.owner}
        toolMode="script"
        defaultViewMode="timestamped"
      >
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

        <h2>Transcript generator or script extractor?</h2>
        <p>
          Use the transcript generator when you only need the spoken words, timestamps and a text
          download. The script extractor also helps you inspect how a video moves from its opening
          line to evidence and a call to action.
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

        <h2>A real video example: from a link to a downloaded TXT</h2>
        <p>
          Paste a public TikTok link, extract an editable spoken script with timestamps,
          replay the original video line by line to verify the wording, then download TXT.
        </p>
        <p>
          Using the practice post linked above: copy its Share → Copy link, paste it into the
          extractor, and select Extract Script. The tool returns the spoken words as an editable
          draft beneath the structure labels. Read the draft against what you hear, correct any
          names or numbers with Edit &amp; search, and use Download .txt to save the finished
          script. The words come from the audio, not from any caption text printed on the screen.
        </p>

        <h2>Line-by-line timestamps and replaying the original</h2>
        <p>
          When timing is available, each line of the draft carries the moment it was spoken.
          Selecting a timestamp highlights the matching transcript line, so you can open the
          Source link, replay that exact moment, and confirm the words before you quote or edit
          them. If a post has no timed transcript, the text is still editable and downloadable —
          just replay the whole video once to check any line you plan to publish.
        </p>

        <h2>Judging the structure labels for yourself</h2>
        <p>
          The Hook, Problem, Solution, Proof, and CTA labels are suggestions drawn from the
          wording, not facts about the video. Accept a label only when the actual spoken line
          supports it: an opening promise can be a hook, a described drawback can be a problem,
          and an observed result can be proof. If a line is a claim rather than evidence, leave
          the label unresolved instead of forwarding it as a finding.
        </p>

        <h2>Script extraction versus plain transcription</h2>
        <p>
          Both workflows start from the same spoken audio. Choose the transcript generator when
          you only need the words, timestamps, and a text download. Choose the script extractor
          when you also need to examine how the video moves from its opening line to evidence
          and a call to action. The extractor never invents lines: the structure draft is an
          editorial layer on top of the transcript, and the transcript remains the source of
          truth for every quoted word.
        </p>

        <h2>More frequently asked questions</h2>
        <h3>Can I extract a script from a private or deleted video?</h3>
        <p>
          No. The extractor reads public TikTok posts only. If the link cannot be reached, no
          transcript is produced — try another public post from the same creator.
        </p>
        <h3>Do the structure labels end up in my TXT download?</h3>
        <p>
          No. The download contains the spoken script you edited. The labels are review aids on
          the page and stay there unless you copy them into the text yourself.
        </p>
        <h3>What if the draft wording differs from what I hear?</h3>
        <p>
          Trust your ears. Correct the line with Edit &amp; search, then replay the original
          moment once more before saving. The transcript is a first pass, and your review is
          what makes the script quotable.
        </p>

        <h2>Frequently asked questions</h2>
        {FAQ.map(({ q, a }) => (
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
