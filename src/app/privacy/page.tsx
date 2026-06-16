import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { PRIVACY_MD } from "@/content/legal";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How ReelTranscript handles your data. We process audio in real time and do not store transcripts. IP rate-limiting data retained 90 days.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <LegalPage source={PRIVACY_MD} />;
}
