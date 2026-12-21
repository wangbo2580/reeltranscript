import { Modes } from "@/components/Modes";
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
      <main className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 sm:py-12">
        <div className="mx-auto mb-5 max-w-3xl text-center">
          <div className="text-xs font-bold uppercase tracking-[0.1em] text-irislight">
            Research · Compare 2–3 sources free
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-ink sm:text-4xl">
            Compare TikTok and Reel transcripts
          </h1>
          <p className="mt-3 text-base leading-7 text-muted">
            Paste links, check the cost, then compare opening lines and supporting quotes. Export a CSV or a
            research brief.
          </p>
        </div>
        <Modes active="Research" />
        <BatchWorkspace />
        <ResearchExample />
      </main>
      <Footer />
    </>
  );
}
