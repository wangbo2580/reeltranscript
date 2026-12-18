import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { USE_CASES } from "@/content/use-cases";

export const metadata: Metadata = {
  title: "TikTok Transcript Use Cases & Workflows",
  description:
    "Practical creator-video workflows for competitor research, ad review, hook analysis, repurposing, batch evidence, and source-linked research.",
  alternates: { canonical: "/use-cases" },
};

// Real public-domain excerpt used in the answer block: the Apollo 11 landing,
// quoted from NASA's technical air-to-ground voice transcription. NASA media
// are in the public domain, so the excerpt carries its source and licence — no
// invented sample creator wording, and no pricing or upsell copy.
const NASA_EXCERPT = `03 06 42 20  Aldrin (LMP): Contact light.
03 06 42 23  Armstrong (CDR): Shutdown.
03 06 42 25  Aldrin (LMP): Engine stop.
03 06 45 41  Armstrong (CDR): Houston, Tranquility Base here. The Eagle has landed.
03 06 45 52  Duke (CC): Roger, Tranquility, we copy you on the ground. You got a bunch of guys about to turn blue. We're breathing again. Thanks a lot.`;

export default function UseCasesPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
        <SectionLabel>Workflows</SectionLabel>
        <h1 className="h-display mb-3 mt-3 max-w-3xl text-[2rem] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.4rem]">
          Creator video research and review workflows
        </h1>
        <p className="mb-10 max-w-3xl text-[15px] leading-7 text-muted">
          Pick the outcome you need after gathering public creator videos: a source-linked audit,
          an ad-review brief, a comparison, or a repurposing handoff. Each workflow starts with
          reviewable evidence instead of an unsupported performance claim.
        </p>
        <section aria-labelledby="tiktok-video-transcript" className="mb-10 rounded-2xl border border-iris/25 bg-overlay p-6">
          <h2 id="tiktok-video-transcript" className="text-[1.3rem] font-extrabold tracking-[-0.02em] text-ink sm:text-[1.5rem]">
            TikTok video transcript: what it gives you and how to get one
          </h2>
          <h3 className="mt-5 text-base font-bold text-ink">What a TikTok video transcript gives you</h3>
          <p className="mt-2 max-w-3xl text-[14px] leading-6 text-muted">
            A TikTok video transcript is the spoken words of a public video as editable text,
            paired with segment timestamps when the source provides timing. Paste a public
            TikTok link into the{" "}
            <Link href="/tiktok-transcript-generator" className="text-irislight">
              TikTok transcript generator
            </Link>{" "}
            and you get an editable, timestamped transcript you can quote, check against the
            audio, or repurpose — right in your browser, no account needed to start.
          </p>
          <h3 className="mt-5 text-base font-bold text-ink">A real transcript example, with source and licence credited</h3>
          <p className="mt-2 max-w-3xl text-[14px] leading-6 text-muted">
            The excerpt below is real, not invented: it quotes NASA&apos;s Apollo 11 technical
            air-to-ground voice transcription at the moment the lunar module landed. Source:
            NASA, Apollo 11 Technical Air-to-Ground Voice Transcription (GET 102:42–102:46).
            Licence: NASA media are in the public domain. This is the kind of verbatim,
            timestamped record a transcript gives you for any public video.
          </p>
          <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-xl border border-line bg-surface p-4 font-mono text-[13px] leading-6 text-body">
            {NASA_EXCERPT}
          </pre>
          <h3 className="mt-5 text-base font-bold text-ink">Three steps: paste the link, review, export</h3>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-[14px] leading-6 text-muted">
            <li>Paste a public TikTok link (tiktok.com/@creator/video/…) into the TikTok transcript generator.</li>
            <li>Review the editable transcript — check names, numbers, and quotes against the timestamped segments.</li>
            <li>Export it: copy the text or download it as a plain-text file.</li>
          </ol>
          <h3 className="mt-5 text-base font-bold text-ink">From transcript to script or subtitles</h3>
          <p className="mt-2 max-w-3xl text-[14px] leading-6 text-muted">
            The same text feeds the workflows on this page: turn it into a structured ad or
            hook brief with the script extractor, or into caption files with the subtitle
            downloader — the{" "}
            <Link href="/tiktok-video-transcript-generator" className="text-irislight">
              tiktok video transcript generator
            </Link>{" "}
            covers that export step. If your source is an audio file rather than a TikTok link, the{" "}
            <Link href="/tools/mp3-to-text" className="text-irislight">
              mp3 to text
            </Link>{" "}
            workflow transcribes it directly.
          </p>
          <h3 className="mt-5 text-base font-bold text-ink">Which workflow fits your next task</h3>
          <p className="mt-2 max-w-3xl text-[14px] leading-6 text-muted">
            A plain verbatim record of one video: start with the{" "}
            <Link href="/tiktok-transcript-generator" className="text-irislight">
              TikTok transcript generator
            </Link>
            . A structured review with evidence fields: the script extractor. Caption or
            subtitle files: the{" "}
            <Link href="/tiktok-subtitle-downloader" className="text-irislight">
              tiktok subtitle download free
            </Link>{" "}
            page builds SRT or VTT from the same public link. Working from an Instagram Reel
            instead, the{" "}
            <Link href="/instagram-transcript-generator" className="text-irislight">
              instagram transcript generator
            </Link>{" "}
            runs the same link-to-text workflow. Pick a workflow below for the full
            step-by-step.
          </p>
        </section>
        <nav aria-label="Choose a transcript product" className="mb-10 grid gap-3 rounded-2xl border border-iris/25 bg-overlay p-5 sm:grid-cols-3">
          <Link href="/" className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-iris">
            <span className="text-sm font-bold text-ink">Generate one transcript</span>
            <span className="mt-1 block text-xs leading-5 text-muted">Use the TikTok Transcript Generator for editable text and timestamps.</span>
          </Link>
          <Link href="/tiktok-script-extractor" className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-iris">
            <span className="text-sm font-bold text-ink">Extract a spoken script</span>
            <span className="mt-1 block text-xs leading-5 text-muted">Review Hook, Problem, Solution, Proof, and CTA against source evidence.</span>
          </Link>
          <div className="relative rounded-xl border border-line bg-surface p-4 transition-colors hover:border-iris">
            <Link href="/tiktok-transcript-api" className="text-sm font-bold text-ink after:absolute after:inset-0">
              tiktok transcript api availability
            </Link>
            <span className="mt-1 block text-xs leading-5 text-muted">Describe an agent, RAG, or automation workflow and expected volume.</span>
          </div>
        </nav>
        <div className="grid gap-4 sm:grid-cols-2">
          {USE_CASES.map((useCase) => (
            <Link
              key={useCase.slug}
              href={`/use-cases/${useCase.slug}`}
              className="rounded-xl border border-line bg-surface p-5 transition-colors hover:border-iris"
            >
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-irislight">
                {useCase.eyebrow}
              </span>
              <h2 className="mt-2 text-lg font-bold text-ink">{useCase.h1} {useCase.h1Accent}</h2>
              <p className="mt-2 text-[13px] leading-6 text-muted">{useCase.description}</p>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
