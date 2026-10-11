import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { PRIVACY_MD } from "@/content/legal";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How ReelTranscript processes source media, handles rate limits, and stores transcripts or bilingual edits only after an explicit Library save.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <LegalPage source={PRIVACY_MD} />;
}
