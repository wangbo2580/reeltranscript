import Script from "next/script";

// Cookieless analytics only — safe to load without consent.
// Cookie-based tools (GA4, Clarity) live in CookieConsent and load only after opt-in.
const PLAUSIBLE_DOMAIN = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
const PLAUSIBLE_SCRIPT_URL =
  process.env.NEXT_PUBLIC_PLAUSIBLE_SCRIPT_URL || "https://plausible.io/js/script.js";
const AHREFS_ID = process.env.NEXT_PUBLIC_AHREFS_ANALYTICS_ID;

export function AnalyticsScripts() {
  return (
    <>
      {PLAUSIBLE_DOMAIN && (
        <Script
          defer
          data-domain={PLAUSIBLE_DOMAIN}
          src={PLAUSIBLE_SCRIPT_URL}
          strategy="afterInteractive"
        />
      )}
      {AHREFS_ID && (
        <Script
          src="https://analytics.ahrefs.com/analytics.js"
          data-key={AHREFS_ID}
          strategy="afterInteractive"
        />
      )}
    </>
  );
}
