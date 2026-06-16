import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { TERMS_MD } from "@/content/legal";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms of Service for ReelTranscript. Free and Pro plans. Users are responsible for the content they submit.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return <LegalPage source={TERMS_MD} />;
}
