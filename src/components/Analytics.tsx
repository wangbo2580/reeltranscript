import Script from "next/script";

// Cookieless analytics only — safe to load without consent.
// Cookie-based tools (GA4, Clarity) live in CookieConsent and load only after opt-in.
// This public, site-specific ShipSolo endpoint is intentionally kept as a
// production fallback so Cloudflare builds cannot silently omit analytics.
const PLAUSIBLE_SCRIPT_URL =
  process.env.NEXT_PUBLIC_PLAUSIBLE_SCRIPT_URL ||
  "https://plausible.shipsolo.io/js/pa-3zBa3eGhRdw_gGMfKauDB.js";
const AHREFS_ID = process.env.NEXT_PUBLIC_AHREFS_ANALYTICS_ID;

export function AnalyticsScripts() {
  return (
    <>
      {PLAUSIBLE_SCRIPT_URL ? (
        <>
          <Script async src={PLAUSIBLE_SCRIPT_URL} strategy="afterInteractive" />
          <Script id="plausible-init" strategy="afterInteractive">
            {`window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};plausible.init();`}
          </Script>
        </>
      ) : null}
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
