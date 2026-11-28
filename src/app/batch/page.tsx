import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { BatchWorkspace } from "@/components/batch/BatchWorkspace";
import { ResearchExample } from "@/components/batch/ResearchExample";

export const metadata: Metadata = {
  title: "Batch TikTok Transcript Generator — Transcribe Multiple Videos at Once",
  description: "Transcribe multiple TikTok videos in one batch: paste public TikTok or Reel links, get timestamped transcripts, and export the evidence matrix as CSV or a client brief.",
  keywords: ["batch TikTok transcript", "transcribe multiple TikTok videos", "TikTok transcript generator", "batch video transcription"],
  alternates: { canonical: "/batch" },
  robots: { index: false, follow: false },
};

export default function BatchPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1200px] px-6 py-12 sm:py-16">
        <div className="mb-8 max-w-3xl">
          <div className="text-xs font-bold uppercase tracking-[0.1em] text-irislight">Free evidence preview · Pro campaign workspace</div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-ink sm:text-4xl">
            Short-video message audit
          </h1>
          <p className="mt-3 text-base leading-7 text-muted">
            Bring the public videos you already selected. Compare what each one actually says,
            correct the draft against timestamp evidence, and export a report that keeps gaps and failures visible.
          </p>
        </div>
        <ResearchExample />
        <BatchWorkspace />
      </main>
      <Footer />
    </>
  );
}
