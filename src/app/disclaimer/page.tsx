import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { DISCLAIMER_MD } from "@/content/legal";

export const metadata: Metadata = {
  title: "AI Transcription Disclaimer",
  description:
    "Transcripts are AI-generated and may contain errors. ReelTranscript is an independent tool, not affiliated with TikTok, Instagram, or Meta.",
  alternates: { canonical: "/disclaimer" },
};

export default function DisclaimerPage() {
  return <LegalPage source={DISCLAIMER_MD} />;
}
