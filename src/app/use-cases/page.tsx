import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { USE_CASES } from "@/content/use-cases";

export const metadata: Metadata = {
  title: "TikTok Transcript Workflows for Creators, Marketers and Research",
  description:
    "Practical TikTok transcript workflows for video-to-text, ChatGPT, competitor research, ad review, hook analysis, repurposing, batch work, and research.",
  alternates: { canonical: "/use-cases" },
};

export default function UseCasesPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
        <SectionLabel>Workflows</SectionLabel>
        <h1 className="h-display mb-3 mt-3 max-w-3xl text-[2rem] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.4rem]">
          Put TikTok transcripts to work
        </h1>
        <p className="mb-10 max-w-3xl text-[15px] leading-7 text-muted">
          Start with a public source and a reviewable transcript, then choose the workflow that
          matches the job: extraction, AI analysis, competitive research, ad review, repurposing,
          batch comparison, or evidence collection.
        </p>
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
