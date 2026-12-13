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
