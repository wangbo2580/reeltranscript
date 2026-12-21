import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Markdown } from "@/lib/markdown";

export function LegalPage({ source }: { source: string }) {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
        <div className="legal-prose [overflow-wrap:anywhere]">
          <Markdown source={source} />
        </div>
      </main>
      <Footer />
    </>
  );
}
