"use client";

// Site measurement, installed from lib/site-config.json (key analyticsTags).
// Shipsite keeps analyticsTags current from the owner's settings, so an id or
// src change needs no code change here. The component renders nothing: on the
// production build only, a mount effect appends each configured vendor tag to
// document.head — preview builds load none. Vendor bootstraps run as ordinary
// code (never inline script text), and every URL named here is a vendor tag
// host; the Plausible src and domain are read from the config.

import { CANONICAL_HOST } from "@/lib/canonical-host";
import { consentForPage } from "@/lib/consent";
import { ensureGoogleTagQueue, GA_MEASUREMENT_ID } from "@/lib/analytics";
import { useEffect } from "react";
import siteConfig from "../../lib/site-config.json";

type AnalyticsTags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

type ClarityStub = ((...args: unknown[]) => void) & { q?: unknown[] };

declare global {
  interface Window {
    clarity?: ClarityStub;
  }
}

function appendScript(src: string, attributes?: Record<string, string>): void {
  if (
    !consentForPage() ||
    Array.from(document.scripts).some(
      (script) => script.src === new URL(src, location.href).href,
    )
  )
    return;
  const script = document.createElement("script");
  script.referrerPolicy = "origin";
  script.src = src;
  script.async = true;
  for (const [key, value] of Object.entries(attributes ?? {})) {
    script.setAttribute(key, value);
  }
  document.head.appendChild(script);
}

let initialized = false;
export function AnalyticsScripts() {
  useEffect(() => {
    // Preview builds and local dev must never load measurement tags.
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    if (window.location.origin !== `https://${CANONICAL_HOST}`) return;
    const tags: AnalyticsTags | undefined = siteConfig.analyticsTags;
    if (!tags || initialized || !consentForPage()) return;
    initialized = true;

    // Each vendor loads only when its key is present in analyticsTags.
    if (GA_MEASUREMENT_ID) {
      const gtag = ensureGoogleTagQueue(window);
      gtag("consent", "default", {
        analytics_storage: "granted",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
      gtag("js", new Date());
      // AnalyticsTracker owns configuration and the single page_view.
      appendScript(
        `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`,
      );
    }

    if (tags.gtm) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(`https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`);
    }

    if (tags.cloudflare) {
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    if (tags.plausible?.src) {
      appendScript(
        tags.plausible.src,
        tags.plausible.domain
          ? { "data-domain": tags.plausible.domain }
          : undefined,
      );
    }
  }, []);

  return null;
}

/** Visit measurement does not imply permission to record a session. */
export function SessionReplay() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production" ||
        location.origin !== `https://${CANONICAL_HOST}` || !consentForPage()) return;
    const tags: AnalyticsTags | undefined = siteConfig.analyticsTags;
    if (tags?.clarity) {
      // Clarity queues calls on the stub until their loader replaces it.
      const clarity: ClarityStub = Object.assign(
        function () {
          // eslint-disable-next-line prefer-rest-params
          (clarity.q = clarity.q || []).push(arguments);
        },
        { q: [] as unknown[] },
      );
      window.clarity = window.clarity || clarity;
      window.clarity("consentv2", { analytics_Storage: "granted", ad_Storage: "denied" });
      appendScript(`https://www.clarity.ms/tag/${tags.clarity}`);
    }
  }, []);
  return null;
}
