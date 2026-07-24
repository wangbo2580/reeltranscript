import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { AccountClient } from "./AccountClient";

export const metadata: Metadata = {
  title: "Account & Billing",
  alternates: { canonical: "/account" },
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <>
      <Header />
      <main className="min-h-[70vh] px-6 py-16">
        <AccountClient />
      </main>
      <Footer />
    </>
  );
}
