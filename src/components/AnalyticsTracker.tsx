"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import {
  flushPendingGaEvents,
  GA_MEASUREMENT_ID,
  GA_READY_EVENT,
  setAnalyticsContext,
  trackEvent,
  trackEventOncePerSession,
} from "@/lib/analytics";
import { useAuth } from "@/lib/useAuth";

const AUTH_EVENT_COOKIE = "rt_auth_event";

export function AnalyticsTracker() {
  const pathname = usePathname();
  const auth = useAuth();
  const lastPageView = useRef("");

  const loginState = auth.loading
    ? "unknown"
    : auth.authenticated
      ? "signed_in"
      : "anonymous";
  const planType =
    auth.plan === "pro" ? auth.planKind ?? "pro" : auth.loading ? "unknown" : "free";

  const syncGa = useCallback(() => {
    if (!window.gtag) return;
    window.gtag("config", GA_MEASUREMENT_ID, {
      anonymize_ip: true,
      send_page_view: false,
      user_id: auth.authenticated ? auth.userId ?? null : null,
    });
    window.gtag("set", "user_properties", {
      login_state: loginState,
      plan_type: planType,
    });
    flushPendingGaEvents();

    const pagePath = `${pathname}${window.location.search}`;
    if (lastPageView.current === pagePath) return;
    lastPageView.current = pagePath;
    window.gtag("event", "page_view", {
      page_title: document.title,
      page_location: window.location.href,
      page_path: pagePath,
      login_state: loginState,
      plan_type: planType,
    });
  }, [auth.authenticated, auth.userId, loginState, pathname, planType]);

  useEffect(() => {
    setAnalyticsContext({ login_state: loginState, plan_type: planType });
    const onReady = () => syncGa();
    window.addEventListener(GA_READY_EVENT, onReady);
    syncGa();
    return () => window.removeEventListener(GA_READY_EVENT, onReady);
  }, [loginState, planType, syncGa]);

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
