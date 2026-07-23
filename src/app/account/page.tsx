import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { AccountClient } from "./AccountClient";

export const metadata: Metadata = {
  title: "Your account — ReelTranscript",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-xl px-6 py-16 sm:py-24">
        <h1 className="text-2xl font-bold text-ink">Your account</h1>
        <AccountClient />
      </main>
      <Footer />
    </>
  );
}
