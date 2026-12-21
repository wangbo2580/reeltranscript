import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { DMCA_MD } from "@/content/legal";

export const metadata: Metadata = {
  title: "Copyright & DMCA Policy",
  description:
    "ReelTranscript copyright and DMCA policy. Email contact@reeltranscript.com about a shared transcript or other material on this site.",
  alternates: { canonical: "/dmca" },
};

export default function DmcaPage() {
  return <LegalPage source={DMCA_MD} />;
}
