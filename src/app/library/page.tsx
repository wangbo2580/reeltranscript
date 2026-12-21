import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { LibraryClient } from "@/components/library/LibraryClient";

export const metadata: Metadata = {
  title: "Script Library",
  description: "Search and review the TikTok and Reel transcripts you explicitly saved.",
  alternates: { canonical: "/library" },
  robots: { index: false, follow: false },
};

export default function LibraryPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1200px] px-6 py-12 sm:py-16">
        <div className="mb-8">
          <div className="text-xs font-bold uppercase tracking-[0.1em] text-irislight">Workspace</div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-ink sm:text-4xl">
            Script Library
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
            Search the transcripts and script structures you chose to save. The Library does not save a copy of your source media.
          </p>
        </div>
        <LibraryClient />
      </main>
      <Footer />
    </>
  );
}
