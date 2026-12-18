import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { safeJsonLd } from "@/lib/json-ld";
import { SITE } from "@/lib/site";

const PATH = "/tiktok-transcript-with-timestamps";
const FAQ = [
  { q: "Can a TikTok transcript include timestamps?", a: "Yes. When transcription returns timed segments, ReelTranscript can show each spoken line beside its start time so you can return to the matching moment." },
  { q: "What is the difference between a timestamped transcript and SRT?", a: "A timestamped transcript is optimized for reading and source navigation. SRT stores start and end times in a subtitle format that video editors and players understand." },
  { q: "Can I cite the generated transcript?", a: "Keep the original video URL and access date as the primary source. Treat the AI transcript as a working aid, verify the quoted wording against the video, and follow the citation rules for your publication or institution." },
  { q: "Why might some timestamps be missing?", a: "A provider may return plain text without reliable segment timing, or the audio may be silent or unreachable. The page does not invent timecodes when reliable segments are unavailable." },
];

export const metadata: Metadata = {
  title: "TikTok Transcript with Timestamps",
  description: "Paste a public TikTok URL and get a readable transcript with timestamps. Jump to exact moments, review quotes, and export timed subtitles when eligible.",
  alternates: { canonical: PATH },
  openGraph: { title: "TikTok Transcript with Timestamps", description: "Turn public TikTok speech into source-linked, timestamped text.", url: PATH },
  twitter: { card: "summary_large_image", title: "TikTok Transcript with Timestamps", description: "Turn public TikTok speech into source-linked, timestamped text." },
};

export default function TikTokTranscriptWithTimestampsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "SoftwareApplication", name: "ReelTranscript Timestamped TikTok Transcript", applicationCategory: "MultimediaApplication", operatingSystem: "Web", url: `${SITE.url}${PATH}`, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
      { "@type": "FAQPage", mainEntity: FAQ.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })) },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <SeoLanding
        h1="TikTok Transcript"
        h1Accent="With Timestamps"
        subhead="Turn a public TikTok into readable spoken text with source times, so quotes, hooks, claims, and editing notes stay connected to the video."
        placeholder="https://www.tiktok.com/@creator/video/..."
        platform="TikTok"
        currentSlug={PATH}
        defaultViewMode="timestamped"
        relatedHrefs={["/", "/tiktok-subtitle-downloader", "/use-cases/tiktok-transcript-for-ugc-agencies", "/use-cases/tiktok-transcript-for-research", "/tools/remove-timestamps-from-transcript"]}
      >
        <h2>Use timestamps to return to the evidence</h2>
        <p>
          Plain text is convenient for reading, but it hides where a statement appears. A timestamped transcript keeps each segment attached to a moment in the source video. That is useful for checking names, locating a hook, preparing edit notes, reviewing a claim, or showing a teammate which line needs attention.
        </p>

        <h2>Choose the output that matches the job</h2>
        <ul>
          <li><strong>Timestamped view:</strong> scan spoken segments and return to uncertain moments.</li>
          <li><strong>Plain TXT:</strong> move the reviewed wording into notes, search, or an AI prompt.</li>
          <li><strong>SRT or WebVTT:</strong> keep both start and end times for a subtitle editor or player.</li>
          <li><strong>Library:</strong> save a signed-in result so corrections and exports do not require another transcription.</li>
        </ul>
        <p>
          When the final destination is a video editor, continue to the <Link href="/tiktok-subtitle-downloader" className="text-irislight">tiktok subtitle download</Link> to turn the reviewed timed lines into SRT or VTT caption files. If timing is no longer useful, the <Link href="/tools/remove-timestamps-from-transcript" className="text-irislight">timestamp remover</Link> creates a clean reading copy locally. Starting from a WebVTT subtitle file instead? The <Link href="/tools/vtt-to-txt" className="text-irislight">vtt to txt</Link> converter turns it into plain text in your browser. Starting from a public TikTok link rather than a file, the <Link href="/tiktok-video-transcript-generator" className="text-irislight">tiktok video transcript generator</Link> produces the timed transcript first.
        </p>

        <h2>A source-aware review sequence</h2>
        <ol>
          <li>Generate the transcript and switch between plain and timestamped views.</li>
          <li>Check proper names, numbers, prices, and quotations against the video.</li>
          <li>Keep the public URL and access date beside any exported evidence.</li>
          <li>Separate what the speaker said from your interpretation of why it matters.</li>
        </ol>

        <h2>Timing is precise navigation, not proof of accuracy</h2>
        <p>
          A timestamp can point to a moment even when automatic speech recognition misheard the words. Music, overlapping speakers, edits, accents, and poor audio can all reduce accuracy. Verify important language against the original and do not use a generated transcript as certified legal or broadcast transcription.
        </p>

        <h2>Frequently asked questions</h2>
        {FAQ.map((item) => <div key={item.q}><h3>{item.q}</h3><p>{item.a}</p></div>)}
      </SeoLanding>
    </>
  );
}
