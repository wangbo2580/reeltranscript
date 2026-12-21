"use client";

import { consentForPage } from "@/lib/consent";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  flushPendingGaEvents,
  GA_MEASUREMENT_ID,
  GA_READY_EVENT,
  safePagePath,
  sessionAttribution,
  setAnalyticsContext,
  trackEvent,
  trackEventOncePerSession,
  trackEventOncePerSessionWithKey,
} from "@/lib/analytics";
import { installSiteEventBridge, reportPageView } from "@/lib/site-events";
import { useAuth } from "@/lib/useAuth";

const AUTH_EVENT_COOKIE = "rt_auth_event";

export function AnalyticsTracker() {
  const pathname = usePathname();
  const auth = useAuth();
  const lastPageView = useRef("");
  const lastSiteEventPath = useRef<string | null>(null);

  const loginState = auth.loading
    ? "unknown"
    : auth.authenticated
      ? "signed_in"
      : "anonymous";
  const planType =
    auth.plan === "pro"
      ? (auth.planKind ?? "pro")
      : auth.loading
        ? "unknown"
        : "free";

  const landing = useMemo(() => {
    if (pathname === "/")
      return {
        platform: "tiktok",
        workflow_mode: "single",
        landing_type: "transcript",
      };
    if (pathname === "/tiktok-subtitle-downloader")
      return {
        platform: "tiktok",
        workflow_mode: "single",
        landing_type: "subtitle_downloader",
      };
    if (pathname === "/tiktok-translator")
      return {
        platform: "tiktok",
        workflow_mode: "single",
        landing_type: "translator",
      };
    if (pathname === "/translate-tiktok-video-to-english")
      return {
        platform: "tiktok",
        workflow_mode: "single",
        landing_type: "translator_english",
      };
    if (pathname === "/translate-tiktok-from-russian")
      return {
        platform: "tiktok",
        workflow_mode: "single",
        landing_type: "translator_russian",
      };
    if (pathname === "/tiktok-transcript-with-timestamps")
      return {
        platform: "tiktok",
        workflow_mode: "single",
        landing_type: "timestamped_transcript",
      };
    if (pathname === "/tiktok-transcript-generator-alternatives")
      return {
        platform: "tiktok",
        workflow_mode: "comparison",
        landing_type: "alternatives",
      };
    if (pathname === "/tiktok-script-extractor")
      return {
        platform: "tiktok",
        workflow_mode: "single",
        landing_type: "script_extractor",
      };
    if (pathname === "/tiktok-transcript-api")
      return {
        platform: "tiktok",
        workflow_mode: "api",
        landing_type: "api_early_access",
      };
    if (pathname === "/tools")
      return {
        platform: "unknown",
        workflow_mode: "utility",
        landing_type: "tools_hub",
      };
    if (pathname.startsWith("/tools/"))
      return {
        platform: "upload",
        workflow_mode: "single",
        landing_type: "utility_tool",
        landing_slug: pathname.slice(7),
      };
    if (pathname === "/use-cases")
      return {
        platform: "tiktok",
        workflow_mode: "guided",
        landing_type: "use_case_hub",
      };
    if (pathname.startsWith("/use-cases/"))
      return {
        platform: "tiktok",
        workflow_mode: "guided",
        landing_type: "use_case",
        landing_slug: pathname.slice(11),
      };
    if (pathname === "/blog" || pathname.startsWith("/blog/"))
      return {
        platform: "tiktok",
        workflow_mode: "content",
        landing_type: "guide",
      };
    // The page left beta on 2026-12-06, but the stored landing_type stays "transcript_beta"
    // so funnel time series in D1 keep one continuous segment.
    if (pathname === "/instagram-transcript-generator")
      return {
        platform: "instagram",
        workflow_mode: "single",
        landing_type: "transcript_beta",
      };
    return null;
  }, [pathname]);

  useEffect(() => {
    installSiteEventBridge();
  }, []);

  // site_events page_view fires once per navigation, including the initial
  // page load — that first row is the visit the live home page records. The
  // ref dedupes re-renders and StrictMode's double-invoked effects, so one
  // path emits exactly one page_view.
  useEffect(() => {
    if (!consentForPage()) return;
    if (lastSiteEventPath.current === pathname) return;
    lastSiteEventPath.current = pathname;
    reportPageView();
  }, [pathname]);

  const syncGa = useCallback(() => {
    if (!window.gtag || !consentForPage() || !GA_MEASUREMENT_ID) return;
    window.gtag("config", GA_MEASUREMENT_ID, {
      page_location: window.location.origin + safePagePath(window.location),
      page_referrer: document.referrer
        .split(/[?#]/)[0]
        .replace(/\/share\/.*/, "/share"),
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      send_page_view: false,
    });
    window.gtag("set", "user_properties", {
      login_state: loginState,
      plan_type: planType,
    });
    flushPendingGaEvents();

    const pagePath = safePagePath(window.location);
    if (lastPageView.current === pagePath) return;
    lastPageView.current = pagePath;
    window.gtag("event", "page_view", {
      page_title: document.title,
      page_location: `${window.location.origin}${pagePath}`,
      page_path: pagePath,
      login_state: loginState,
      plan_type: planType,
    });
  }, [loginState, planType]);

  useEffect(() => {
    const pagePath = safePagePath(window.location);
    setAnalyticsContext({
      login_state: loginState,
      plan_type: planType,
      page_path: pagePath,
      ...sessionAttribution(window.location, document.referrer),
    });
    if (landing) {
      trackEventOncePerSessionWithKey("landing_view", pagePath, {
        ...landing,
        outcome: "viewed",
      });
    }
    const onReady = () => syncGa();
    window.addEventListener(GA_READY_EVENT, onReady);
    syncGa();
    return () => window.removeEventListener(GA_READY_EVENT, onReady);
  }, [landing, loginState, planType, syncGa]);

  useEffect(() => {
    if (auth.loading) return;
    trackEventOncePerSession("auth_session_resolved", {
      login_state: loginState,
      plan_type: planType,
    });

    if (!auth.authenticated) return;
    const cookie = document.cookie
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${AUTH_EVENT_COOKIE}=`));
    if (!cookie) return;
    const authEvent = cookie.slice(cookie.indexOf("=") + 1);
    document.cookie = `${AUTH_EVENT_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax; Secure`;
    if (authEvent === "login" || authEvent === "sign_up") {
      trackEvent(authEvent, { method: "google" });
    }
  }, [auth.authenticated, auth.loading, loginState, planType]);

  return null;
}
