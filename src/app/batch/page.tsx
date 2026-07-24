import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { BatchWorkspace } from "@/components/batch/BatchWorkspace";

export const metadata: Metadata = {
  title: "Batch Short-Video Script Research",
  description: "Compare transcripts, hooks, proof, and calls to action across up to 10 TikTok or Reel URLs.",
  alternates: { canonical: "/batch" },
  robots: { index: false, follow: false },
};

export default function BatchPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1200px] px-6 py-12 sm:py-16">
        <div className="mb-8 max-w-3xl">
          <div className="text-xs font-bold uppercase tracking-[0.1em] text-irislight">Pro workspace</div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-ink sm:text-4xl">
            Batch short-video script research
          </h1>
          <p className="mt-3 text-base leading-7 text-muted">
            Process up to 10 links, compare the exact script structure, and export a clean CSV for your brief or swipe file.
          </p>
        </div>
        <BatchWorkspace />
      </main>
      <Footer />
    </>
  );
}
