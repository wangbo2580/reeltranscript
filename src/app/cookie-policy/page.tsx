import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { COOKIE_MD } from "@/content/legal";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description:
    "How ReelTranscript uses cookies. Plausible is cookieless; GA4 and Microsoft Clarity load only after you accept analytics cookies.",
  alternates: { canonical: "/cookie-policy" },
};

export default function CookiePolicyPage() {
  return <LegalPage source={COOKIE_MD} />;
}
