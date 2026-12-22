"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnalyticsTracker } from "./AnalyticsTracker";
import { AnalyticsScripts, SessionReplay } from "./Analytics";
import {
  mayMeasurePath,
  clearAnalyticsStorage,
  consentKey,
  consentForPage,
  readChoice,
  setOptionalAnalytics,
  type Consent,
} from "@/lib/consent";
import { GA_MEASUREMENT_ID } from "@/lib/analytics";

function revoke() {
  setOptionalAnalytics(false);
  window.gtag?.("consent", "update", {
    analytics_storage: "denied",
    ad_storage: "denied",
  });
  window.clarity?.("consentv2", { analytics_Storage: "denied", ad_Storage: "denied" });
  Reflect.set(window, "ga-disable-" + GA_MEASUREMENT_ID, true);
  clearAnalyticsStorage();
  // Unmounting React cannot unload vendor code already executing in the document.
  window.location.reload();
}

function privacySignal() {
  return (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}

export function CookieConsent() {
  const [enabled, enable] = useState(false);
  const [explicit, setExplicit] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    let disposed = false;
    let generation = 0;
    function apply(allow: boolean, choice: Consent | null) {
      setOptionalAnalytics(allow);
      enable(allow);
      setExplicit(allow && choice === "accepted");
      if (!allow) clearAnalyticsStorage();
    }
    async function hydrate() {
      const current = ++generation;
      const stored = readChoice();
      if (!mayMeasurePath(location.pathname) || privacySignal()) {
        apply(false, stored);
        return;
      }
      // Do not override an unreadable refusal when site storage is blocked.
      try {
        localStorage.getItem(consentKey);
      } catch {
        apply(false, null);
        return;
      }
      if (stored) {
        apply(stored === "accepted", stored);
        return;
      }
      // A regional default must not persist as an explicit acceptance.
      let ask = false;
      try {
        const response = await fetch("/api/measurement-policy", {
          cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
          signal: AbortSignal.timeout(3500),
        });
        if (response.ok) ask = (await response.json() as { ask?: unknown } | null)?.ask === true;
      } catch { /* An unavailable lookup uses the same default as an unknown region. */ }
      if (disposed || current !== generation || readChoice()) return;
      apply(!ask, null);
      if (ask) setShow(true);
    }
    const timer = window.setTimeout(() => void hydrate(), 0);
    function open() {
      setShow(true);
    }
    function changed(event: StorageEvent) {
      if (event.key !== null && event.key !== consentKey) return;
      ++generation;
      setShow(false);
      if (readChoice() !== "accepted" && consentForPage()) revoke();
      else void hydrate();
    }
    window.addEventListener("storage", changed);
    window.addEventListener("open-cookie-prefs", open);
    return () => {
      disposed = true;
      clearTimeout(timer);
      window.removeEventListener("storage", changed);
      window.removeEventListener("open-cookie-prefs", open);
    };
  }, []);

  function choose(value: Consent) {
    try {
      localStorage.setItem(consentKey, value);
    } catch {
      if (value === "accepted") return;
    }
    const allow = value === "accepted" && mayMeasurePath(location.pathname) && !privacySignal();
    setOptionalAnalytics(allow);
    enable(allow);
    setExplicit(allow);
    setShow(false);
    if (!allow) {
      if (enabled) revoke();
      else clearAnalyticsStorage();
    }
  }
  return (
    <>
      {enabled && (
        <>
          <AnalyticsScripts />
          <AnalyticsTracker />
          {explicit && <SessionReplay />}
        </>
      )}
      {show && (
        <div className="fixed inset-x-0 bottom-0 z-[100] border-t border-line bg-surface/95 px-5 py-4 backdrop-blur">
          <div className="mx-auto flex max-w-[1100px] flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13px] leading-[1.6] text-muted">
              {privacySignal() ? "Your browser's privacy signal keeps optional analytics off."
                : enabled && !explicit
                  ? "Visit analytics are on. Choose Essential only to turn them off or Accept all to also allow masked session recordings."
                  : "May we use analytics cookies to measure visits and actions, and record sessions with text masking? You can change your choice in Cookie Preferences."}{" "}
              {enabled && (
                <strong>
                  Save your work before withdrawing. Open tabs on this site may reload.{" "}
                </strong>
              )}
              <Link href="/cookie-policy" className="text-irislight underline">
                Cookie Policy
              </Link>
            </p>
            <div className="flex flex-shrink-0 gap-2">
              <button
                type="button"
                onClick={() => choose("rejected")}
                className="min-h-11 rounded-lg border border-line px-4 py-2 text-[13px] font-semibold text-body transition-colors hover:border-iris hover:text-body"
              >
                Essential only
              </button>
              {!privacySignal() && <button
                type="button"
                onClick={() => choose("accepted")}
                className="min-h-11 rounded-lg border border-line px-4 py-2 text-[13px] font-semibold text-body transition-colors hover:border-iris"
              >
                Accept all
              </button>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
