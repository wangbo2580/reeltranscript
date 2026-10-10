import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { REFUND_MD } from "@/content/legal";

export const metadata: Metadata = {
  title: "Refund Policy",
  description:
    "ReelTranscript refund policy for eligible first-time subscriptions and unused one-time minute packs. Payments and approved refunds are processed through Creem.",
  alternates: { canonical: "/refund" },
};

export default function RefundPage() {
  return <LegalPage source={REFUND_MD} />;
}
