import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { TranscribeTool } from "@/components/TranscribeTool";
import { TrackedLink } from "@/components/TrackedLink";
import { safeJsonLd } from "@/lib/json-ld";
import { SEARCH_INTENTS } from "@/lib/search-intents";
import { SITE } from "@/lib/site";

const { owner: PATH, label, title, description } = SEARCH_INTENTS.tiktokTranscript;
const CANONICAL_URL = `${SITE.url}${PATH}`;
const FREE_TERMS = "Free: up to 3 transcripts a day, 5 minutes per video. No signup needed.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: CANONICAL_URL },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    title: `${title} | ${SITE.name}`,
    description,
    url: CANONICAL_URL,
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: SITE.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} | ${SITE.name}`,
    description,
    images: ["/og-image.png"],
  },
};

const FAQ = [
  {
    q: "Can I get a TikTok transcript if the video has no captions?",
    a: "The tool transcribes spoken audio, so the creator does not need to have added captions. The public video must be reachable and contain audible speech. Words shown only on screen are not included.",
  },
  {
    q: "What if I remember a phrase but cannot find it in the text?",
    a: "Try one distinctive word instead of the whole phrase. Speech recognition may spell a name differently or write a number as a digit. Read the surrounding sentences and listen to the original before deciding that a line is missing.",
  },
  {
    q: "How do I copy just one sentence on my phone?",
    a: "Press and hold a word in the plain transcript, drag the selection handles to cover the sentence, then choose Copy from your device menu. The Copy TXT button copies the full original transcript instead.",
  },
  {
    q: "Can I check a passage without timestamps?",
    a: "Yes. Find a distinctive phrase immediately before the passage and listen for it while playing the video. Use that phrase as your starting point rather than guessing a time from the position of a line in the text.",
  },
  {
    q: "How do I keep my corrections when I download the transcript?",
    a: "Choose Edit & search, make your corrections, then select Save draft. Use Download .txt beside the editing controls to save the revised text before leaving the page. A page draft is separate from saving the source transcript to your Library.",
  },
];

const RELATED = [
  {
    page: SEARCH_INTENTS.generatorWorkflow,
    intent: "generator_workflow",
    detail: "Troubleshoot a link that fails or a draft that seems incomplete.",
  },
  {
    page: SEARCH_INTENTS.timestampedTranscript,
    intent: "timestamped_transcript",
    detail: "Keep a quote beside its source time when timed segments are available.",
  },
  {
    page: SEARCH_INTENTS.subtitleDownloader,
    intent: "subtitle_download",
    detail: "Prepare captions for a player or editor. SRT and VTT exports require timing and a minute pack or Pro.",
  },
  {
    page: SEARCH_INTENTS.videoToText,
    intent: "video_to_text",
    detail: "Turn the spoken words into a checklist, brief, or document draft.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      "@id": `${CANONICAL_URL}#transcript-tool`,
      name: `${SITE.name} ${label}`,
      url: CANONICAL_URL,
      description,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web",
      offers: {
        "@type": "Offer",
        name: "Free",
        price: "0",
        priceCurrency: "USD",
        description: FREE_TERMS,
      },
    },
    {
      "@type": "FAQPage",
      "@id": `${CANONICAL_URL}#faq`,
      mainEntity: FAQ.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ],
};

export default function TikTokTranscriptPage() {
  return (
    <>
      <Header />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <main id="top">
        <section
          aria-labelledby="transcript-title"
          className="relative overflow-hidden px-4 pb-9 pt-7 sm:px-6 sm:pb-14 sm:pt-12"
        >
          <div className="glow-hero" aria-hidden="true" />
          <div className="relative z-10 mx-auto max-w-[960px] text-center">
            <h1 id="transcript-title" className="h-display text-3xl font-extrabold text-ink sm:text-5xl">
              {label}
            </h1>
            <p className="mx-auto mb-5 mt-3 max-w-[580px] text-balance text-[15px] leading-6 text-body sm:text-base">
              Paste a public TikTok video link to read the spoken words, copy a passage, or download TXT.
            </p>
            <TranscribeTool
              compact
              mode="transcript"
              defaultViewMode="plain"
              trackLocation={PATH.slice(1)}
              placeholder="https://www.tiktok.com/@creator/video/..."
            />
            <p className="mt-3 text-[13px] leading-5 text-muted">{FREE_TERMS}</p>
          </div>
        </section>

        <article className="mx-auto max-w-[1008px] px-4 pb-16 sm:px-6">
          <section aria-labelledby="reading-title" className="border-t border-linesub py-10 sm:py-14">
            <div className="grid items-start gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
              <div>
                <h2 id="reading-title" className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                  Find and copy a passage in context
                </h2>
                <ol className="mt-5 list-decimal space-y-4 pl-5 text-[15px] leading-7 text-body marker:font-bold marker:text-irislight">
                  <li className="pl-1">
                    <strong className="text-ink">Read the plain text first.</strong> Follow the conversation
                    from the opening line. Notice where the speaker changes the subject, answers a question,
                    or adds an exception.
                  </li>
                  <li className="pl-1">
                    <strong className="text-ink">Look for a distinctive word.</strong> Open Edit &amp; search
                    and enter a name, place, or short phrase. The match count tells you whether the word
                    occurs more than once. Read each occurrence before choosing a passage.
                  </li>
                  <li className="pl-1">
                    <strong className="text-ink">Check the wording.</strong> Replay the original video,
                    especially around names, numbers, and words like “not” or “only.” When available,
                    switch to Timestamped to locate the relevant segment. AI transcription can miss words.
                  </li>
                  <li className="pl-1">
                    <strong className="text-ink">Keep the right amount of text.</strong> Select and copy
                    the passage you need, or use Copy TXT for the full original. Keep the video URL
                    alongside your notes so you can check the quote again.
                  </li>
                </ol>
              </div>

              <figure className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
                <figcaption className="text-xs font-bold uppercase tracking-[0.08em] text-irislight">
                  Example · Fictional museum video
                </figcaption>
                <h3 className="mt-3 text-xl font-bold tracking-tight text-ink">
                  When can visitors use the side entrance?
                </h3>
                <blockquote className="mt-5 rounded-xl border border-linesub bg-canvas p-4 text-base leading-8 text-body">
                  Staff use the side entrance at eight.{" "}
                  <mark className="box-decoration-clone rounded-sm bg-iris/25 px-1 text-ink">
                    Visitors can use the side entrance from nine. On Sundays, it stays closed.
                  </mark>
                </blockquote>
                <p className="mt-4 text-sm leading-6 text-body">
                  A search for “side entrance” finds two matches. The first gives staff hours.
                  The second gives visitor hours, but stopping there would send someone to a
                  closed door on Sunday.
                </p>
                <p className="mt-3 border-t border-line pt-3 text-sm leading-6 text-muted">
                  <strong className="text-body">What to copy:</strong> both highlighted sentences.
                  Together they explain what “it” refers to and preserve the Sunday exception.
                </p>
              </figure>
            </div>
          </section>

          <section aria-labelledby="notes-title" className="border-t border-linesub py-10">
            <h2 id="notes-title" className="text-2xl font-bold tracking-tight text-ink">
              Keep the quote separate from your notes
            </h2>
            <p className="mt-4 max-w-[760px] text-[15px] leading-7 text-body">
              Download the transcript as TXT if you want a reading copy. For a research note,
              put the exact words in quotation marks and record the creator, source link, and
              access date. Add a source time only if you can verify it. Write your interpretation
              on a separate line so it cannot be mistaken for something the speaker said.
            </p>
            <p className="mt-3 max-w-[760px] text-[15px] leading-7 text-muted">
              For the museum example, “Use a different entrance on Sunday” is a possible reminder
              for yourself, not a direct quote. The speaker never says which other entrance is open.
            </p>
          </section>

          <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20 border-t border-linesub py-10">
            <h2 id="faq-title" className="text-2xl font-bold tracking-tight text-ink">
              TikTok transcript questions
            </h2>
            <div className="mt-3 divide-y divide-linesub">
              {FAQ.map(({ q, a }) => (
                <div key={q} className="py-5">
                  <h3 className="text-base font-semibold text-ink">{q}</h3>
                  <p className="mt-2 max-w-[760px] text-[15px] leading-7 text-muted">{a}</p>
                </div>
              ))}
            </div>
          </section>

          <nav aria-labelledby="related-title" className="border-t border-linesub pt-10">
            <h2 id="related-title" className="text-2xl font-bold tracking-tight text-ink">
              Need a different output?
            </h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {RELATED.map(({ page, intent, detail }) => (
                <TrackedLink
                  key={page.owner}
                  href={page.owner}
                  eventName="workflow_path_click"
                  eventProps={{
                    source_page: PATH,
                    destination: page.owner,
                    intent,
                    placement: "transcript_reader_related",
                  }}
                  className="block rounded-xl border border-line bg-surface p-5 transition-colors hover:border-iris focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-irislight"
                >
                  <span className="block text-[15px] font-semibold text-irislight">{page.label}</span>
                  <span className="mt-1.5 block text-sm leading-6 text-muted">{detail}</span>
                </TrackedLink>
              ))}
            </div>
          </nav>
        </article>
      </main>
      <Footer />
    </>
  );
}
