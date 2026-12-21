"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnalyticsTracker } from "./AnalyticsTracker";
import { AnalyticsScripts } from "./Analytics";
import {
  mayMeasurePath,
  clearAnalyticsStorage,
  consentKey,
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
  window.clarity?.("consent", false);
  Reflect.set(window, "ga-disable-" + GA_MEASUREMENT_ID, true);
  clearAnalyticsStorage();
  // Unmounting React cannot unload vendor code already executing in the document.
  window.location.reload();
}

export function CookieConsent() {
  const [accepted, enable] = useState(false);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const hydrate = () => {
      const stored = readChoice();
      const allow = stored === "accepted" && mayMeasurePath(location.pathname);
      setOptionalAnalytics(allow);
      enable(allow);
      setShow(!stored);
      if (stored !== "accepted") clearAnalyticsStorage();
    };
    const timer = window.setTimeout(hydrate, 0);
    function open() {
      setShow(true);
    }
    function changed(e: StorageEvent) {
      if (e.key !== null && e.key !== consentKey) return;
      if (readChoice() !== "accepted" && accepted) {
        enable(false);
        revoke();
      } else hydrate();
    }
    window.addEventListener("storage", changed);
    window.addEventListener("open-cookie-prefs", open);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("storage", changed);
      window.removeEventListener("open-cookie-prefs", open);
    };
  }, [accepted]);
  function choose(value: Consent) {
    try {
      localStorage.setItem(consentKey, value);
    } catch {
      // Fail closed when the preference cannot be stored.
      if (value === "accepted") {
        setShow(false);
        return;
      }
    }
    const allow = value === "accepted" && mayMeasurePath(location.pathname);
    setOptionalAnalytics(allow);
    enable(allow);
    setShow(false);
    if (value === "rejected") {
      if (accepted) revoke();
      else clearAnalyticsStorage();
    }
  }
  return (
    <>
      {accepted && (
        <>
          <AnalyticsScripts />
          <AnalyticsTracker />
        </>
      )}
      {show && (
        <div className="fixed inset-x-0 bottom-0 z-[100] border-t border-line bg-surface/95 px-5 py-4 backdrop-blur">
          <div className="mx-auto flex max-w-[1100px] flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13px] leading-[1.6] text-muted">
              We use essential storage for sign-in, quotas and checkout. May we
              also measure visits and actions with analytics cookies and masked
              session recordings? Change your choice in Cookie Preferences.{" "}
              {accepted && (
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
              <button
                type="button"
                onClick={() => choose("accepted")}
                className="min-h-11 rounded-lg border border-line px-4 py-2 text-[13px] font-semibold text-body transition-colors hover:border-iris"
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
