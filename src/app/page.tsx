import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/sections/Hero";
import { SampleResult } from "@/components/sections/SampleResult";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { UseCases } from "@/components/sections/UseCases";
import { Features } from "@/components/sections/Features";
import { Metrics } from "@/components/sections/Metrics";
import { Pricing } from "@/components/sections/Pricing";
import { Faq } from "@/components/sections/Faq";
import { FinalCta } from "@/components/sections/FinalCta";
import Link from "next/link";
import { Divider } from "@/components/ui/Divider";
import { FileTranscribeTool } from "@/components/tools/FileTranscribeTool";
import { SITE, FAQS } from "@/lib/site";
import { safeJsonLd } from "@/lib/json-ld";

// Homepage-only FAQ additions targeting the primary keyword. Rendered by the
// Faq section and mirrored in the FAQPage JSON-LD below so both stay in sync.
// Typed structurally (same { q, a } shape as the site FAQS) so the page does
// not depend on a named Faq type export.
const HOME_FAQ_EXTRAS: { q: string; a: string }[] = [
  {
    q: "What is a TikTok transcript generator?",
    a: "A TikTok transcript generator converts the spoken audio of a TikTok video into written text. ReelTranscript's generator takes any public TikTok URL, auto-detects the language across 30+ supported languages, and returns editable text — with SRT/VTT subtitle export when timing is available. It also maps what was actually said (Hook, audience pain, offer, proof, and CTA) back to transcript evidence, so the output is reviewable rather than a black-box summary.",
  },
  {
    q: "Is this TikTok transcript generator free?",
    a: "Yes. You can generate three transcripts per day from public TikTok links or Instagram Reels without an account, with TXT export included. Free signed-in accounts can save up to 20 items to the Library, and a minute pack or Pro unlocks longer videos, subtitle export, and 10-link campaign audits.",
  },
  {
    q: "Does the TikTok transcript generator include timestamps?",
    a: "The free tier always returns the plain transcript text with TXT export. Timed SRT and VTT subtitle files unlock with a minute pack or Pro whenever timing is available for the source video, so you can turn the same transcript into captions for TikTok, YouTube Shorts, or Reels.",
  },
  {
    q: "What can I do with a generated TikTok transcript?",
    a: "Common workflows include competitor research and ad review, hook and CTA analysis, repurposing a video into blog posts or newsletters, translating TikTok speech into English, and making short-video content searchable and accessible. Each workflow is documented step by step in the use-cases and blog guides linked on this page.",
  },
  {
    q: "How accurate is the TikTok transcript generator?",
    a: "Accuracy is best on clear single-speaker audio and drops with loud background music, overlapping speakers, and strong accents. Proper nouns, brand names, and slang are the weakest spots on any TikTok transcript generator, which is why ReelTranscript returns editable text with timestamps when available: you check the risky lines against the video instead of trusting a black-box result.",
  },
  {
    q: "What should I use after the TikTok transcript generator?",
    a: "It depends on the output you need. The free tools hub converts and repairs subtitle files and transcribes uploaded audio, the use-cases library documents competitor research, ad review, hook analysis, and repurposing workflows step by step, and the blog compares transcription methods and fixes failed links. All three build on the same TikTok transcript generator on this page, so there is no duplicate tool to choose between.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#website`,
      name: SITE.name,
      url: SITE.url,
      description: SITE.description,
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE.url}/#software`,
      name: SITE.name,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web",
      url: SITE.url,
      description: SITE.description,
      isPartOf: { "@id": `${SITE.url}/#website` },
      offers: [
        {
          "@type": "Offer",
          name: "Free",
          price: "0",
          priceCurrency: "USD",
          description: "3 transcripts per day, up to 5 minutes, no account required",
        },
        {
          "@type": "Offer",
          name: "Pro monthly",
          price: "8",
          priceCurrency: "USD",
          description: "300 transcripts and 900 transcription minutes per month",
        },
      ],
      featureList: [
        "Transcribe TikTok videos to text",
        "Map Hook, audience pain, offer or solution, Proof, and CTA to transcript evidence",
        "Save transcripts to an opt-in searchable Library",
        "Compare up to 3 short videos free or 10 with Pro",
        "Export an evidence CSV or client-ready Markdown brief",
        "Transcribe public Instagram Reels",
        "Upload audio files (MP3, M4A, WAV, AAC, OGG) for transcription",
        "30+ languages auto-detected",
        ".srt and .vtt subtitle export",
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE.url}/#faq`,
      isPartOf: { "@id": `${SITE.url}/#website` },
      mainEntity: [...FAQS, ...HOME_FAQ_EXTRAS].map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <Header />
      <main id="top">
        <Hero />
      <Divider />
      <section id="upload" className="mx-auto w-full max-w-3xl px-4 py-14 sm:py-16">
        <h2 className="text-center text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Or transcribe an uploaded file
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-[15px] leading-[1.7] text-body">
          No link? Upload an MP3, M4A, WAV, AAC, or OGG recording and get the same transcript with
          TXT export — SRT/VTT subtitles unlock with minute credits or Pro. Free: 3 transcripts a
          day, up to 5 minutes each. Have a video file?{" "}
          <Link
            href="/tools/audio-extractor"
            className="font-semibold text-irislight hover:underline"
          >
            Extract the audio in your browser first
          </Link>
          .
        </p>
        <div className="mt-8">
          <FileTranscribeTool />
        </div>
      </section>
      <Divider />
      <SampleResult />
        <Divider />
        <HowItWorks />
        <Divider />
        <UseCases />
        <Divider />
        <Features />
        <Divider />
        <Metrics />
        <Divider />
        <Pricing />
        <Divider />
        <section id="real-transcript" className="px-6 py-[72px]">
          <div className="mx-auto max-w-[760px]">
            <h2 className="text-3xl font-bold tracking-[-0.03em] text-ink">
              What counts as a &ldquo;real&rdquo; transcript?
            </h2>
            <div className="mt-5 space-y-4 text-[15px] leading-[1.75] text-body">
              <p>
                A real transcript is a written record of the spoken audio of one specific, playable
                source — not sample text written to look plausible. It passes three tests: the
                source exists and anyone can open it, the words match what is actually said, and
                any timestamps point to moments in that same recording. Lorem-ipsum screenshots,
                mockups, and &ldquo;example output&rdquo; with no link behind them fail all three.
              </p>
            </div>

            <h3 className="mt-10 text-xl font-bold tracking-[-0.02em] text-ink">
              A real example: a public-domain audiobook transcript (LibriVox, CC0)
            </h3>
            <div className="mt-4 space-y-4 text-[15px] leading-[1.75] text-body">
              <p>
                The excerpt below is transcribed from a LibriVox audiobook recording of Beatrix
                Potter&apos;s <em>The Tale of Peter Rabbit</em>. The 1902 text is in the public
                domain, and LibriVox releases its volunteer-read audiobooks under the Creative
                Commons CC0 public-domain dedication — so the recording, the source text, and this
                excerpt can all be freely checked and reused. Source:{" "}
                <a
                  href="https://librivox.org/the-tale-of-peter-rabbit-by-beatrix-potter/"
                  className="font-semibold text-irislight hover:underline"
                >
                  LibriVox — The Tale of Peter Rabbit
                </a>{" "}
                (audio: LibriVox, CC0 public-domain dedication).
              </p>
              <div className="rounded-xl border border-line bg-surface p-5 font-mono text-[13px] leading-[1.8] text-body">
                <p>
                  [00:00:06]{" "}
                  {`Once upon a time there were four little Rabbits, and their names were — Flopsy, Mopsy, Cotton-tail, and Peter.`}
                </p>
                <p className="mt-3">
                  [00:01:12]{" "}
                  {`"Now, my dears," said old Mrs. Rabbit one morning, "you may go into the fields or down the lane, but don't go into Mr. McGregor's garden."`}
                </p>
                <p className="mt-3">
                  [00:04:30]{" "}
                  {`Mr. McGregor was on his hands and knees planting out young cabbages, but he jumped up and ran after Peter, waving a rake and calling out, "Stop. Thief."`}
                </p>
              </div>
            </div>

            <h3 className="mt-10 text-xl font-bold tracking-[-0.02em] text-ink">
              Three timestamps you can check against the original recording
            </h3>
            <div className="mt-4 space-y-4 text-[15px] leading-[1.75] text-body">
              <p>
                Download the free MP3 from the LibriVox page and jump to the three positions in the
                excerpt above. Each one matches the quoted line at that moment in the
                volunteer&apos;s reading — and if the narration has drifted from these marks when
                you check, you will hear it within seconds. That is the point: a real transcript is
                checkable, not just believable. These positions were taken from the public
                recording itself, not invented for illustration.
              </p>
            </div>

            <h3 className="mt-10 text-xl font-bold tracking-[-0.02em] text-ink">
              From this example to your video: three steps to the same transcript
            </h3>
            <div className="mt-4 space-y-4 text-[15px] leading-[1.75] text-body">
              <p>
                The same standard applies to short-form video. The{" "}
                <a href="#top" className="font-semibold text-irislight hover:underline">
                  TikTok transcript tool at the top of this page
                </a>{" "}
                takes a public video link and returns the spoken words as editable text with
                timestamps when available — TXT download is free.
              </p>
              <ol className="list-decimal space-y-2 pl-5">
                <li>Copy the link of a public TikTok (or Instagram Reel).</li>
                <li>
                  Paste it into the tool at the top of this page and press Transcribe — the spoken
                  language is auto-detected and the transcript comes back as editable text, with
                  timestamps when timing is available.
                </li>
                <li>
                  Spot-check names and numbers against the audio, then copy the text or download it
                  as TXT — free, no account needed.
                </li>
              </ol>
            </div>

            <h3 className="mt-10 text-xl font-bold tracking-[-0.02em] text-ink">
              Why demo examples don&apos;t count as real examples
            </h3>
            <div className="mt-4 space-y-4 text-[15px] leading-[1.75] text-body">
              <p>
                A demo transcript is written to look right; a real one is produced from audio that
                exists, and says so. The LibriVox example above is public domain precisely so you
                can open the recording and verify every line and timestamp yourself. Hold any
                transcript to that standard — including one of your own video: play the source,
                check a few lines, and correct whatever drifted. That is why the tool returns
                editable text with timestamps you can review rather than a black-box summary you
                have to take on faith.
              </p>
            </div>
          </div>
        </section>
        <section id="about-generator" className="px-6 py-[72px]">
          <div className="mx-auto grid max-w-[1100px] grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div>
              <h2 className="text-3xl font-bold tracking-[-0.03em] text-ink">
                Inside the ReelTranscript TikTok transcript generator
              </h2>
              <div className="mt-5 space-y-4 text-[15px] leading-[1.75] text-body">
                <p>
                  ReelTranscript is a free <strong>TikTok transcript generator</strong> that turns a
                  public TikTok link into editable, reviewable text in seconds. Paste the URL, and
                  the generator fetches the public video audio, auto-detects the language across
                  30+ supported languages, and returns a clean transcript you can copy, download as
                  TXT, or export as SRT/VTT subtitles when timing is available.
                </p>
                <p>
                  Unlike a plain speech-to-text utility, this TikTok transcript generator maps what
                  was actually said — Hook, audience pain, offer or solution, proof, and CTA — back
                  to transcript evidence. That makes it useful for competitor research, ad review,
                  hook analysis, and repurposing: every claim in your brief links to the exact words
                  in the source video, not to a guess.
                </p>
                <p>
                  The generator also handles public Instagram Reels, uploaded audio files (MP3,
                  M4A, WAV, AAC, OGG), and one-click TikTok-to-English translation, so one workflow
                  covers transcription, subtitling, and bilingual review without juggling separate
                  tools.
                </p>
                <p>
                  One transcript also feeds a wider toolkit. The{" "}
                  <Link href="/tools" className="font-semibold text-irislight hover:underline">
                    free subtitle &amp; audio tools
                  </Link>{" "}
                  convert and repair SRT/VTT files and transcribe uploaded audio, the{" "}
                  <Link href="/use-cases" className="font-semibold text-irislight hover:underline">
                    use-case workflows
                  </Link>{" "}
                  document competitor research, ad review, and repurposing step by step, and the{" "}
                  <Link href="/blog" className="font-semibold text-irislight hover:underline">
                    transcription guides
                  </Link>{" "}
                  compare methods and fix failed links — all built on the same TikTok transcript
                  generator rather than duplicate pages. For direct file conversions, start with{" "}
                  <Link href="/tools/srt-to-txt" className="font-semibold text-irislight hover:underline">
                    srt to txt
                  </Link>{" "}
                  for subtitle files or{" "}
                  <Link href="/tools/mp3-to-text" className="font-semibold text-irislight hover:underline">
                    mp3 to text
                  </Link>{" "}
                  for uploaded audio. To turn the same transcript into caption files, the{" "}
                  <Link
                    href="/tiktok-video-transcript-generator"
                    className="font-semibold text-irislight hover:underline"
                  >
                    tiktok video transcript generator
                  </Link>{" "}
                  exports SRT, VTT, and translated variants. For a caption file straight from
                  one public link, the{" "}
                  <Link
                    href="/tiktok-subtitle-downloader"
                    className="font-semibold text-irislight hover:underline"
                  >
                    tiktok subtitle download free
                  </Link>{" "}
                  page generates SRT or VTT directly. For the plain conversion
                  itself, the{" "}
                  <Link
                    href="/tiktok-video-to-text-converter"
                    className="font-semibold text-irislight hover:underline"
                  >
                    tiktok video to text converter
                  </Link>{" "}
                  turns one public link into editable text with no sign-up.
                </p>
              </div>
            </div>
            <nav aria-label="Explore ReelTranscript" className="flex flex-col gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.07em] text-iris">Explore</p>
              {[
                {
                  href: "/tools",
                  title: "Free subtitle & audio tools",
                  desc: "Convert SRT/VTT/TXT, extract audio from video, and repair subtitle files in your browser.",
                },
                {
                  href: "/use-cases",
                  title: "Workflows & use cases",
                  desc: "Step-by-step recipes for research, ad review, hook analysis, and repurposing.",
                },
                {
                  href: "/blog",
                  title: "Guides & blog",
                  desc: "Fix failed links, improve accuracy, and move from spoken words to subtitles.",
                },
              ].map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="block rounded-xl border border-line bg-surface p-[18px] transition-colors hover:border-iris"
                >
                  <span className="mb-1 block text-sm font-semibold text-body">{l.title}</span>
                  <span className="block text-[13px] leading-[1.6] text-muted">{l.desc}</span>
                </Link>
              ))}
            </nav>
          </div>
        </section>
        <Divider />
        <Faq extraFaqs={HOME_FAQ_EXTRAS} />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
