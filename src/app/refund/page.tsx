import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { REFUND_MD } from "@/content/legal";

export const metadata: Metadata = {
  title: "Refund Policy",
  description:
    "ReelTranscript refund policy. 7-day refund for eligible first-time monthly or annual subscribers. Processed via Creem, our Merchant of Record.",
  alternates: { canonical: "/refund" },
};

export default function RefundPage() {
  return <LegalPage source={REFUND_MD} />;
}
