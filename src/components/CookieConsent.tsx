"use client";

import Script from "next/script";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ensureGoogleTagQueue,
  GA_MEASUREMENT_ID,
  GA_READY_EVENT,
} from "@/lib/analytics";

const KEY = "rt_cookie_consent"; // "accepted" | "rejected"
const RAW_CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID;
// Only accept Microsoft's alphanumeric project id shape: the value is interpolated
// into an inline script, so arbitrary environment text must never reach it.
const CLARITY_ID =
  RAW_CLARITY_ID && /^[a-z0-9]{6,20}$/i.test(RAW_CLARITY_ID) ? RAW_CLARITY_ID : undefined;

// Manages the cookie banner and gates GA4 + Clarity behind explicit consent.
// Plausible / Ahrefs are cookieless and handled separately in AnalyticsScripts.
export function CookieConsent() {
  const [consent, setConsent] = useState<string | null>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(KEY);
    } catch {
      // Treat unavailable storage as no prior choice; the banner still works in-memory.
    }
    // Reconcile browser-only consent state after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConsent(stored);
    setShow(stored === null);
    const open = () => setShow(true);
    window.addEventListener("open-cookie-prefs", open);
    return () => window.removeEventListener("open-cookie-prefs", open);
  }, []);

  useEffect(() => {
    if (consent !== "accepted") return;
    const gtag = ensureGoogleTagQueue(window);
    gtag("js", new Date());
    gtag("config", GA_MEASUREMENT_ID, {
      anonymize_ip: true,
      send_page_view: false,
    });
    window.dispatchEvent(new Event(GA_READY_EVENT));
  }, [consent]);

  function choose(value: "accepted" | "rejected") {
    try {
      localStorage.setItem(KEY, value);
    } catch {
      // Consent remains valid for this page even if browser storage is blocked.
    }
    setConsent(value);
    setShow(false);
  }

  const hasCookieTools = Boolean(GA_MEASUREMENT_ID || CLARITY_ID);

  return (
    <>
      {/* Consent-gated, cookie-based analytics */}
      {consent === "accepted" && GA_MEASUREMENT_ID && (
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          strategy="afterInteractive"
        />
      )}
      {consent === "accepted" && CLARITY_ID && (
        <Script id="clarity-init" strategy="afterInteractive">
          {`
            (function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "${CLARITY_ID}");
            // The visitor explicitly accepted analytics cookies, so pass the consent
            // signal Clarity requires from EEA/UK/CH visitors before it sets cookies.
            window.clarity("consent", true);
          `}
        </Script>
      )}

      {/* Banner — only when cookie-based tools are configured and choice is pending */}
      {show && hasCookieTools && (
        <div className="fixed inset-x-0 bottom-0 z-[100] border-t border-line bg-surface/95 px-5 py-4 backdrop-blur">
          <div className="mx-auto flex max-w-[1100px] flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13px] leading-[1.6] text-muted">
              We use cookieless analytics by default. With your consent we also use analytics
              cookies (GA4, Clarity) to improve the site.{" "}
              <Link href="/cookie-policy" className="text-irislight underline">
                Cookie Policy
              </Link>
            </p>
            <div className="flex flex-shrink-0 gap-2">
              <button
                type="button"
                onClick={() => choose("rejected")}
                className="rounded-lg border border-line px-4 py-2 text-[13px] font-medium text-muted transition-colors hover:border-iris hover:text-body"
              >
                Essential only
              </button>
              <button
                type="button"
                onClick={() => choose("accepted")}
                className="rounded-lg border border-irislight/35 bg-iris px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-irisdeep"
              >
                Accept all
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
