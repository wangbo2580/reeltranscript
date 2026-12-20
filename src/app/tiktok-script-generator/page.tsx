import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { ToolBridge } from "@/components/tools/ToolBridge";
import { safeJsonLd } from "@/lib/json-ld";
import { SITE } from "@/lib/site";

const PATH = "/tiktok-script-generator";

const FAQ = [
  {
    q: "Is this TikTok script generator free to use?",
    a: "Yes. The free tier generates 3 scripts per day from public TikTok videos up to 5 minutes, with TXT copy and download included and no account required.",
  },
  {
    q: "Does it work online without installing anything?",
    a: "Yes. The generator runs in the browser: paste a public TikTok URL, generate the script, then copy or download the text. There is nothing to install and no sign-up needed for the free tier.",
  },
  {
    q: "How is a script generator different from the script extractor?",
    a: "The generator focuses on producing the spoken script quickly as editable text. The extractor keeps the transcript visible while reviewing an evidence-linked Hook, Problem, Solution, Proof, and CTA draft.",
  },
  {
    q: "Can the generated script include timestamps?",
    a: "When transcription returns timed segments, each spoken line can be shown beside its start time. SRT and VTT subtitle exports unlock with a paid plan, while TXT copy and download stay free.",
  },
];

export const metadata: Metadata = {
  title: "TikTok Script Generator — Free & Online",
  description:
    "Use the free online TikTok script generator to turn a public video link into clean, editable script text with timestamps. No sign-up, no download.",
  alternates: { canonical: PATH },
  openGraph: {
    title: "TikTok Script Generator — Free & Online",
    description:
      "Turn a public TikTok into a clean, editable spoken script — free and online, no sign-up.",
    url: PATH,
  },
  twitter: {
    card: "summary_large_image",
    title: "TikTok Script Generator — Free & Online",
    description:
      "Turn a public TikTok into a clean, editable spoken script — free and online, no sign-up.",
  },
};

export default function TikTokScriptGeneratorPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "ReelTranscript TikTok Script Generator",
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web",
        url: `${SITE.url}${PATH}`,
        description:
          "Free online generator that turns a public TikTok link into a clean, editable spoken script with timestamps when available.",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: [
          "Generate the spoken script from a public TikTok URL",
          "Copy or download the script as TXT",
          "Show each spoken line beside its start time when timed segments are available",
          "Export the script and structure draft as CSV or JSON",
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

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(structuredData) }}
      />
      <SeoLanding
        h1="TikTok Script"
        h1Accent="Generator"
        subhead="Paste a public TikTok link to generate its spoken script as clean, editable text — free, online, and without a sign-up. Timestamps stay attached when the source provides them."
        placeholder="https://www.tiktok.com/@creator/video/..."
        platform="TikTok"
        currentSlug={PATH}
        toolMode="script"
        relatedHrefs={[
          "/",
          "/tools",
          "/tiktok-script-extractor",
          "/tiktok-transcript-with-timestamps",
          "/tiktok-subtitle-downloader",
        ]}
      >
        <h2>What the TikTok script generator produces</h2>
        <p>
          The generator returns the spoken words of a public TikTok as editable text, so you can
          reuse a hook, study pacing, adapt the idea in your own voice, or move the wording into a
          doc, spreadsheet, or AI prompt. When transcription returns timed segments, each line can
          be shown beside its start time, and the structure draft labels the hook, problem,
          solution, proof, and call to action against the exact transcript evidence.
        </p>

        <h2>Script generator, transcript tool, or extractor?</h2>
        <p>
          Writing a new script means starting with your own words. If you want to review what was
          actually said in a video, you can{" "}
          <Link href="/tiktok-script-extractor">extract the spoken script from an existing tiktok</Link>
          {" "}and check the wording against the source.
        </p>
        <p>
          This page is built for one job: turning a TikTok link into its script fast. If you need a
          different output, start from the page that matches it instead of fighting the format:
        </p>
        <div className="not-prose grid gap-3 sm:grid-cols-2" aria-label="Choose a TikTok workflow">
          <Link
            href="/"
            className="rounded-xl border border-line bg-canvas/40 p-4 transition-colors hover:border-iris"
          >
            <span className="block text-sm font-semibold text-ink">I only need the spoken words</span>
            <span className="mt-1 block text-xs leading-5 text-muted">
              The TikTok transcript generator returns plain text with timestamps — the fastest route to editable words.
            </span>
          </Link>
          <Link
            href="/tiktok-transcript-with-timestamps"
            className="rounded-xl border border-line bg-canvas/40 p-4 transition-colors hover:border-iris"
          >
            <span className="block text-sm font-semibold text-ink">I need source-linked timestamps</span>
            <span className="mt-1 block text-xs leading-5 text-muted">
              Read every spoken segment beside its time so quotes and edit notes stay verifiable.
            </span>
          </Link>
          <Link
            href="/tiktok-script-extractor"
            className="rounded-xl border border-line bg-canvas/40 p-4 transition-colors hover:border-iris"
          >
            <span className="block text-sm font-semibold text-ink">I want an evidence-linked audit</span>
            <span className="mt-1 block text-xs leading-5 text-muted">
              The TikTok script extractor reviews Hook, Problem, Solution, Proof, and CTA against transcript evidence.
            </span>
          </Link>
          <Link
            href="/tools"
            className="rounded-xl border border-line bg-canvas/40 p-4 transition-colors hover:border-iris"
          >
            <span className="block text-sm font-semibold text-ink">I need subtitle-file utilities</span>
            <span className="mt-1 block text-xs leading-5 text-muted">
              The free tools index covers subtitle conversion, subtitle repair, and audio extraction.
            </span>
          </Link>
        </div>

        <h2>How to generate a TikTok script in three steps</h2>
        <ol>
          <li>Copy the public TikTok video URL from the app share sheet or your browser address bar.</li>
          <li>Paste it into the field above and run the generator — the script appears when the source is reachable, usually within seconds.</li>
          <li>Copy the text, download a .txt file, or export CSV/JSON with the structure draft attached to the source URL.</li>
        </ol>

        <h2>What stays free, and when paying helps</h2>
        <ul>
          <li>Free: 3 generated scripts per day, public videos up to 5 minutes, no account or card required.</li>
          <li>One-time 200-minute pack ($4.99): videos up to 60 minutes, with SRT/VTT subtitle export for credit-funded results.</li>
          <li>Pro ($8/month or $59/year): 300 transcripts and 900 transcription minutes a month, 10-link campaign audits, and unlimited Library storage.</li>
        </ul>
        <div className="not-prose">
          <ToolBridge
            line="Need more than three scripts a day, or videos longer than five minutes? Paid plans keep the same paste-link workflow with higher limits and subtitle exports."
            ctaLabel="See plans and pricing"
            ctaHref="/#pricing"
            from="tiktok_script_generator"
          />
        </div>

        <h2>Review the draft before you reuse it</h2>
        <p>
          The script is produced by automatic speech recognition, so names, numbers, and slang can
          come out wrong — especially with music, overlapping speakers, or strong accents. Check
          important wording against the video before publishing. Adapt the idea in your own voice
          and respect the creator&apos;s rights instead of republishing their words.
        </p>

        <h2>From a tiktok video to script: the three-step method</h2>
        <p>
          People who search “tiktok to script” usually want one of two things: the spoken words
          pulled out of a video, or those words reshaped into a script they can film themselves.
          This tiktok script generator handles both in one paste-link workflow:
        </p>
        <ol>
          <li>Paste the public TikTok link. The generator transcribes the audio and keeps timestamps beside each spoken line when the source provides them.</li>
          <li>Read the timestamped transcript and mark the hook, the middle turn, and the call to action — the times tell you exactly when each beat lands in the original.</li>
          <li>Rewrite each beat into your own script with the template below, then film it. Copy and TXT download stay free, so the rewrite step is never paywalled.</li>
        </ol>

        <h2>A tiktok video to script example: transcript in, script out</h2>
        <p>
          Here is how one clip moves through this tiktok video to script workflow: the transcript
          below is what the generator returns, and the script is what a creator keeps for filming.
          The wording is a representative example of a short talking-head clip, not a claim about
          any specific account.
        </p>
        <p className="text-sm font-semibold text-ink">Transcript with timestamps (generator output)</p>
        <pre className="overflow-x-auto whitespace-pre rounded-lg border border-linesub bg-canvas p-3 text-sm">{`00:00 Hook: you are charging your phone wrong, and it costs you battery life
00:05 Body: most people close every app before bed, but that actually makes
            the phone work harder in the morning
00:12 Proof: I left mine alone for a week and the battery health did not move
00:16 CTA: follow and I will show you the two settings that matter`}</pre>
        <p className="text-sm font-semibold text-ink">Script after rewriting (what you film)</p>
        <pre className="overflow-x-auto whitespace-pre rounded-lg border border-linesub bg-canvas p-3 text-sm">{`HOOK (0-3s): Say the mistake out loud — “you are charging your phone wrong.”
BODY (3-12s): One sentence of why it is wrong, then one sentence of proof from
              your own week of testing. Cut every filler word.
CLOSE (12-15s): Ask for the follow and name the next video’s topic.`}</pre>
        <p>
          Notice what changed: the hook got shorter and speaks to the viewer, the body keeps only
          the claim and the proof, and the close asks for one specific action. The timestamps in
          the transcript are what make the rewrite fast — you can jump back to the exact source
          moment instead of scrubbing the whole video.
        </p>

        <h2>A copyable script rewrite template (hook, body, close)</h2>
        <p>
          Paste your transcript over this template and fill each slot in your own words:
        </p>
        <pre className="overflow-x-auto whitespace-pre rounded-lg border border-linesub bg-canvas p-3 text-sm">{`HOOK (first 3 seconds)
  — State the mistake, the surprise, or the promise in one spoken line.
  — Borrow the strongest phrase from the transcript, but say it to “you”.`
}</pre>
        <pre className="overflow-x-auto whitespace-pre rounded-lg border border-linesub bg-canvas p-3 text-sm">{`BODY (middle of the video)
  — One claim, one piece of proof, one example — in that order.
  — Keep the timing: if the original beat lands at 0:05, land yours early too.`
}</pre>
        <pre className="overflow-x-auto whitespace-pre rounded-lg border border-linesub bg-canvas p-3 text-sm">{`CLOSE (final 3 seconds)
  — One action only: follow, comment a word, or watch the next video.
  — Name what the viewer gets for doing it.`}</pre>
        <p>
          The template keeps the original video&apos;s pacing because you start from timestamped
          words, not from memory. If a rewrite is for a client or a campaign, export the CSV or
          JSON with the structure draft so the hook, problem, solution, proof, and CTA stay
          attached to the source link.
        </p>

        <h2>Frequently asked questions about turning a TikTok into a script</h2>
        <div>
          <h3>Do I need the audio file to run a tiktok to script conversion?</h3>
          <p>
            No. The public TikTok link is enough — the generator fetches and transcribes the audio
            server-side, so there is nothing to download or upload first.
          </p>
        </div>
        <div>
          <h3>Can I use the transcript as my script directly?</h3>
          <p>
            You can, but it reads like speech: filler, false starts, and jokes that depend on the
            visuals. The three-step method and the template above turn that raw material into a
            script you can perform in one take.
          </p>
        </div>
        <div>
          <h3>Do the timestamps survive into my rewritten script?</h3>
          <p>
            The transcript keeps them, and your rewrite can borrow them as beat markers. SRT and
            VTT exports with full timing unlock on a paid plan; the free tier covers TXT copy and
            download.
          </p>
        </div>
        <div>
          <h3>Is the tiktok script generator free enough for daily rewriting?</h3>
          <p>
            The free tier generates 3 scripts per day from public videos up to 5 minutes, which
            covers a daily posting habit. Existing paid plans raise the limits without changing
            the paste-link workflow.
          </p>
        </div>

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
