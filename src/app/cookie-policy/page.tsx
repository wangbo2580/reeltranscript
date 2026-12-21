import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { COOKIE_MD } from "@/content/legal";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description:
    "Manage essential storage, optional analytics, session recordings and cookie choices on ReelTranscript.",
  alternates: { canonical: "/cookie-policy" },
};

export default function CookiePolicyPage() {
  return <LegalPage source={COOKIE_MD} />;
}
