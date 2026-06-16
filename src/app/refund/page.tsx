import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { REFUND_MD } from "@/content/legal";

export const metadata: Metadata = {
  title: "Refund Policy",
  description:
    "ReelTranscript refund policy. 7-day refund for first-time monthly/annual subscribers; 30-day refund for Lifetime. Processed via PayPal.",
  alternates: { canonical: "/refund" },
};

export default function RefundPage() {
  return <LegalPage source={REFUND_MD} />;
}
