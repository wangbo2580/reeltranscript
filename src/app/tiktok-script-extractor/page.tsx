import type { Metadata } from "next";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { TrackedLink } from "@/components/TrackedLink";
import { safeJsonLd } from "@/lib/json-ld";
import { SEARCH_INTENTS } from "@/lib/search-intents";

const searchIntent = SEARCH_INTENTS.scriptExtractor;

export const metadata: Metadata = {
  title: searchIntent.title,
  description: searchIntent.description,
  alternates: { canonical: searchIntent.owner },
  openGraph: {
    title: searchIntent.title,
    description: searchIntent.description,
    url: searchIntent.owner,
  },
  twitter: {
    card: "summary_large_image",
    title: searchIntent.title,
    description: searchIntent.description,
  },
};

export default function TikTokScriptExtractorPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "ReelTranscript TikTok Script Extractor",
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web",
        url: "https://reeltranscript.com/tiktok-script-extractor",
        description: searchIntent.description,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: [
          "Extract the spoken script from a public TikTok URL",
          "Copy clean, editable transcript text",
          "Review Hook, Problem, Solution, Proof, and CTA against transcript evidence",
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "What does the TikTok script extractor identify?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "It returns the transcript and a reviewable Hook, Problem, Solution, Proof, and CTA draft with timestamp evidence when available.",
            },
          },
          {
            "@type": "Question",
            name: "Does it predict whether a TikTok will go viral?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "No. It extracts script evidence and does not invent a virality score or claim that a script caused performance.",
            },
          },
        ],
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
      h1Accent="Extractor"
      subhead="Paste a public TikTok link to extract its spoken script as clean, editable text. Then review the Hook, audience pain, offer or solution, proof, and CTA against the exact transcript evidence."
      placeholder="https://www.tiktok.com/@creator/video/..."
      platform="TikTok"
      currentSlug="/tiktok-script-extractor"
      toolMode="script"
    >
      <h2>Extract the spoken script, then inspect its structure</h2>
      <p>
        ReelTranscript first gives you the spoken words as editable transcript text. It then maps
        every section back to a line in that transcript, so you can see the opening hook, the pain
        being named, the offer or solution, the proof, and the final call to action without
        pretending that the tool knows how the video performed.
      </p>

      <h2>Transcript generator or script extractor?</h2>
      <p>
        Use the transcript generator when you only need the exact spoken words, timestamps, and
        a text download. Stay here when the job is to inspect how a short video moves from its
        opening line to evidence and a call to action.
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

      <h2>What the evidence-first result looks like</h2>
      <p>
        This short example is illustrative, not copied from a creator. Each label keeps the
        original line and timestamp visible so you can disagree with the draft instead of
        trusting an unexplained score.
      </p>
      <div className="not-prose grid gap-3 sm:grid-cols-2" aria-label="Illustrative script analysis">
        {[
          ["0:00", "Hook", "Your best product demo may be hiding in your support inbox."],
          ["0:04", "Problem", "Teams answer the same customer question but never reuse the proof."],
          ["0:10", "Solution", "Turn one resolved question into a 20-second before-and-after script."],
          ["0:18", "Proof", "The answer already contains the objection, fix, and customer language."],
          ["0:25", "CTA", "Save one strong support answer and script the demo today."],
        ].map(([time, label, text]) => (
          <div key={label} className="rounded-xl border border-linesub bg-canvas/40 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.07em] text-irislight">
              <span className="font-mono text-[11px] text-muted">{time}</span>
              {label}
            </div>
            <p className="mt-2 text-sm leading-6 text-body">{text}</p>
          </div>
        ))}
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
      <p><strong>What does it identify?</strong> The transcript plus a reviewable Hook, Problem, Solution, Proof, and CTA draft, with timestamp evidence when the source provides it.</p>
      <p><strong>Does it predict virality?</strong> No. It extracts evidence and never assigns a made-up performance score.</p>
      </SeoLanding>
    </>
  );
}
