import Script from "next/script";

// Cookieless analytics only — safe to load without consent.
// Cookie-based tools (GA4, Clarity) live in CookieConsent and load only after opt-in.
// Use a same-origin proxy so privacy blockers and regional DNS failures do not
// silently prevent the configured ShipSolo tracker from loading.
const PLAUSIBLE_SCRIPT_URL = "/api/analytics/plausible/script";
const AHREFS_ID = process.env.NEXT_PUBLIC_AHREFS_ANALYTICS_ID;

export function AnalyticsScripts() {
  return (
    <>
      {PLAUSIBLE_SCRIPT_URL ? (
        <>
          <Script async src={PLAUSIBLE_SCRIPT_URL} strategy="afterInteractive" />
          <Script id="plausible-init" strategy="afterInteractive">
            {`
              window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)};
              plausible.init=plausible.init||function(i){plausible.o=i||{}};
              plausible.init({
                endpoint: "/api/analytics/plausible/event",
                transformRequest: function(payload) {
                  if (payload && payload.u) {
                    try {
                      var url = new URL(payload.u);
                      ["checkout_id", "checkout", "auth"].forEach(function(key) {
                        url.searchParams.delete(key);
                      });
                      payload.u = url.toString();
                    } catch (_) {}
                  }
                  return payload;
                }
              });
            `}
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
