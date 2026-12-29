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

const NASA_EXCERPT = `Lunar module: Contact light.
[…]
Lunar module: The Eagle has landed.`;

export default function UseCasesPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-5 py-9 sm:py-16">
        <SectionLabel>Workflows</SectionLabel>
        <h1 className="h-display mb-3 mt-3 max-w-3xl text-[2rem] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.4rem]">
          Creator video research and review workflows
        </h1>
        <p className="mb-10 max-w-3xl text-[15px] leading-7 text-muted">
          Pick the outcome you need after gathering public creator videos: a source-linked audit,
          an ad-review brief, a comparison, or a repurposing handoff. Each workflow starts with
          reviewable evidence instead of an unsupported performance claim.
        </p>
        <aside className="mx-auto my-5 max-w-3xl rounded-xl border border-line bg-surface p-4 text-sm leading-6 text-body">
          <p>For the spoken words, choose the original source. Keep the post description separately for your review.</p>
          <div className="mt-2 flex flex-wrap gap-x-5 font-semibold text-irislight underline underline-offset-4">
            <Link className="inline-flex min-h-11 items-center" href="/instagram-transcript-generator">Review an Instagram Reel transcript</Link>
            <Link className="inline-flex min-h-11 items-center" href="/tiktok-transcript-generator">Transcribe TikTok audio to text</Link>
            <Link className="inline-flex min-h-11 items-center" href="/tools/mp3-to-text">Start with a voice recording</Link>
          </div>
        </aside>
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
            and you can get an editable transcript with available timestamps to quote, check against the
            audio, or repurpose — right in your browser, no account needed to start.
          </p>
          <h3 className="mt-5 text-base font-bold text-ink">A real transcript example with a gap marked</h3>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
            In the Apollo 11 landing sequence, two short calls mark different moments.
            The bracketed gap below stands for omitted speech. Read the mission commentary in the
            NASA transcript of the landing sequence (report 19740019322, printed page 66).
            The speaker labels are simplified. Keep a gap visible if you use these lines in a brief.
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
        <article className="legal-prose mx-auto max-w-3xl px-4 pb-16 pt-8">
          <h2>Build a review from one spoken claim</h2>
          <p>Imagine you are checking a creator video before an ad goes live. The presenter says “I fitted this drawer divider in five minutes after measuring the rails.” The overlay says “Five minute install.” The shopping description says “Fits every drawer.” Those statements make different promises. A useful review keeps the three sources separate so the person approving the ad can see exactly which one needs work.</p>
          <p>Start a note with the video address, the account shown on the post, the date you checked it and the first few words you heard. If you only have a recording, include the file name and version instead. A date you watched a video tells the reviewer when you checked it. Leave the original publication date blank unless you can confirm it on the post.</p>
          <p>Use the transcript to find the claim and bring along at least one sentence on each side. The previous line may describe a tool the creator already had. The next one may reveal that a bracket took an extra hour to fit. Copy the surrounding lines before deciding how much context the final brief needs. Use the <Link href="/tiktok-quote-finder">quote finder</Link> if you already have a long draft and know one distinctive word.</p>
          <h2>Record what the video actually demonstrates</h2>
          <p>In the divider example, the speaker describes a personal experience. You can verify that they said five minutes by replaying the line. To verify how long the installation took, you need different evidence. Check whether the video shows the entire process and whether any steps happen between cuts. A time lapse or a jump from the unopened box to the finished drawer leaves the duration unresolved.</p>
          <p>Write a review note that another editor can act on. For this example, keep the spoken claim attributed to the presenter. Ask the editor to show where the measurement starts. Ask the product owner to supply a supported range of drawer widths before using a universal fit statement. Each note identifies a specific missing piece and the person who can resolve it.</p>
          <p>You can practice this check with the <Link href="/#example">drawer recording on the homepage</Link>. Listen for the width and the location of the measurement. Write both in one sentence. Change the draft measurement, copy it and compare the copy with the audio. The exercise shows why a correct number can still lead to a bad instruction when the reference points are missing.</p>
          <h2>Compare a TikTok and a Reel without mixing the sources</h2>
          <p>Suppose the TikTok opens with the drawer sticking and the Reel opens with the finished divider. Make one note for each version before comparing them. Keep separate columns for the opening words, first visible action, demonstration and final request. The same creator can reuse the middle of a recording while changing both ends. A single transcript cannot establish which opening a viewer saw.</p>
          <p>For a public Reel, start from the Reel address. For an authorized audio track from the editor, use the recording itself. Ask whether it is the raw narration or the mix from the published version. Background conversation, an added disclaimer or a cut sentence can change the meaning. If you cannot access one version, mark the comparison incomplete and keep the verified version usable.</p>
          <p>When you find matching speech, use words as the first alignment point. A shared sentence might begin at four seconds in one clip and nine seconds in the other. Record both positions if available. If the next shared sentence has a different offset, inspect the edit between them. Never paste all the times from one platform into the other without checking the cut.</p>
          <p>For several sources, open the <Link href="/batch">batch workspace</Link>. Inspect the list for duplicate links and check the cost estimate before starting. Keep completed rows while you investigate a failed source. A failed row means the comparison lacks evidence for that video. It tells you nothing about whether its opening was effective.</p>
          <h2>Turn an observation into a testable creative brief</h2>
          <p>A useful brief starts with the viewer problem. In this exercise, a divider looks right until the drawer closes. One possible opening shows the obstruction before explaining how to measure. Another starts with a demonstration of the correct measuring points. Write a new line for each opening in your own voice and keep the original quote in a separate evidence note.</p>
          <p>Choose one question for the comparison. For example, do more viewers reach the measuring demonstration when they see the obstruction first? Use the same demonstration, duration and closing request in both versions if possible. Record the audience, dates and distribution conditions. Different posting times or a paid promotion can change the audience even when the edit is identical.</p>
          <p>A transcript helps you describe the difference between openings. To evaluate the outcome, you need observations from the published videos. Compare the share of viewers who reached the same point in the demonstration, and note how many people started each clip. If those observations are unavailable, label your recommendation as a proposal and state what would change your mind.</p>
          <h2>Hand off a quote, a caption and a decision</h2>
          <p>For the person writing the article, deliver the exact sentence, enough context to explain the condition, the source address and a location they can find. If the clip has no time information, include the preceding phrase as a search cue. Check that someone opening the note can find the line without relying on your browser history.</p>
          <p>For the person cutting the video, deliver the approved wording and timed captions for the correct edit when available. Include a warning if a subtitle overlaps a product label or covers an important measurement. Watch once with sound off to check whether the instruction remains understandable. Watch again with sound on to catch captions that appear before the demonstration.</p>
          <p>For the person approving the claim, highlight what is still uncertain. An example decision might allow the creator to describe their own experience while holding the universal fit line for evidence. Keep the decision date and the reviewed version together. When a revised clip arrives, verify the changed line and its neighboring sentences before replacing the earlier note.</p>
          <h2>Reopen the review after a revision</h2>
          <p>If an editor removes the measurement to shorten the clip, revisit every item that depended on that number. The quotation may be accurate for the first cut and absent from the second. An old subtitle can still mention the width even when the new narration omits it. Keep both versions until the person responsible for the final export confirms which one was approved.</p>
          <p>Before sending the package, ask a colleague to locate the original phrase, identify the promised result and explain the remaining uncertainty using only the handoff. If they need to ask which clip you meant, add a source identifier. If they treat an editorial suggestion as something the creator said, separate the proposed wording from the direct quotation more clearly.</p>
        </article>
      </main>
      <Footer />
    </>
  );
}
