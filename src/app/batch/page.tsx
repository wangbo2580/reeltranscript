import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { BatchWorkspace } from "@/components/batch/BatchWorkspace";
import { ResearchExample } from "@/components/batch/ResearchExample";
import { SITE } from "@/lib/site";

const BATCH_METADATA_TITLE = "Batch Transcribe TikTok & Reel Videos — Free Batch Transcript Tool";
const BATCH_METADATA_DESCRIPTION =
  "Transcribe multiple public TikTok or Instagram Reel URLs in one batch — 3 free, 10 with Pro — and export timestamped transcripts as a source-linked evidence report.";

export const metadata: Metadata = {
  title: BATCH_METADATA_TITLE,
  description: BATCH_METADATA_DESCRIPTION,
  alternates: { canonical: "/batch" },
  robots: { index: true, follow: true },
  openGraph: {
    title: BATCH_METADATA_TITLE,
    description: BATCH_METADATA_DESCRIPTION,
    url: `${SITE.url}/batch`,
    siteName: SITE.name,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: BATCH_METADATA_TITLE,
    description: BATCH_METADATA_DESCRIPTION,
  },
};

export default function BatchPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1200px] px-6 py-12 sm:py-16">
        <div className="mb-8 max-w-3xl">
          <div className="text-xs font-bold uppercase tracking-[0.1em] text-irislight">Free evidence preview · Pro campaign workspace</div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-ink sm:text-4xl">
            Batch transcribe TikTok & Reel videos
          </h1>
          <p className="mt-3 text-base leading-7 text-muted">
            Paste the public TikTok or Instagram Reel links you already collected. Transcribe each
            one, compare what the scripts actually say, correct the draft against timestamp
            evidence, and export a report that keeps gaps and failures visible.
          </p>
        </div>
        <ResearchExample />
        <BatchWorkspace />
      </main>
      <Footer />
    </>
  );
}
