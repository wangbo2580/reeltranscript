// Lightweight event tracking — queues for Plausible and also emits to GA4 when present.

import { consentForPage } from "./consent";
import siteConfig from "../../lib/site-config.json";
import {
  landingFamilyFromPath,
  sourceClassFromEntry,
  type FunnelAttribution,
} from "@/lib/funnel-attribution";

type EventPrimitive = string | number | boolean | undefined;
type EcommerceItem = Record<string, EventPrimitive>;
export type EventProps = Record<string, EventPrimitive | EcommerceItem[]>;
type PlausibleProps = Record<string, EventPrimitive>;
export type WorkflowMode = "single" | "batch";

type PlausibleFunction = {
  (eventName: string, options?: { props?: PlausibleProps }): void;
  q?: unknown[][];
};

const SESSION_EVENT_PREFIX = "rt_event:";

const ATTRIBUTION_SESSION_KEY = "rt_attribution";
const MAX_PENDING_GA_EVENTS = 50;

export const GA_MEASUREMENT_ID =
  siteConfig.analyticsTags?.ga4 || process.env.NEXT_PUBLIC_GA_ID || "";
export const GA_READY_EVENT = "rt-ga-ready";

/**
 * Canonical GA4 key-conversion events for the tool funnel. Each fires once per
 * user action: a submitted transcription, a successful transcription, and a
 * copied or downloaded result. Register these exact names as key events in the
 * GA4 admin console.
 */
export const KEY_CONVERSION_EVENTS = {
  submitTranscribe: "submit_transcribe",
  transcribeSuccess: "transcribe_success",
  resultCopyOrDownload: "result_copy_or_download",
} as const;

export type KeyConversionEvent =
  (typeof KEY_CONVERSION_EVENTS)[keyof typeof KEY_CONVERSION_EVENTS];

/**
 * Every tool surface already reports these funnel events through trackEvent
 * (homepage tool, upload tools, batch workspace, transcript and translation
 * results), so the canonical key-conversion event is derived here in one place
 * and stays consistent across all paths.
 */
const KEY_CONVERSION_ALIASES: Record<string, KeyConversionEvent> = {
  transcript_submit: KEY_CONVERSION_EVENTS.submitTranscribe,
  transcription_completed: KEY_CONVERSION_EVENTS.transcribeSuccess,
  result_copy: KEY_CONVERSION_EVENTS.resultCopyOrDownload,
  result_download: KEY_CONVERSION_EVENTS.resultCopyOrDownload,
};

/** Canonical key-conversion event for a funnel event name, if it maps to one. */
export function keyConversionFor(name: string): KeyConversionEvent | undefined {
  return KEY_CONVERSION_ALIASES[name];
}

let analyticsContext: PlausibleProps = {};
const pendingGaEvents: Array<{ name: string; props: EventProps }> = [];

declare global {
  interface Window {
    plausible?: PlausibleFunction;
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

type GoogleTagTarget = Pick<Window, "dataLayer" | "gtag">;

/**
 * Install the queue shape required by gtag.js. Google processes command
 * arguments objects here; pushing rest-parameter arrays leaves the tag loaded
 * but the queued config and events are not dispatched.
 */
export function ensureGoogleTagQueue(
  target: GoogleTagTarget,
): NonNullable<Window["gtag"]> {
  target.dataLayer ??= [];
  target.gtag ??= function gtag() {
    // gtag.js requires the function's arguments object, not a rest-parameter array.
    // eslint-disable-next-line prefer-rest-params
    target.dataLayer?.push(arguments);
  };
  return target.gtag;
}

function plausibleClient(): PlausibleFunction {
  if (window.plausible) return window.plausible;
  const queued: PlausibleFunction = (...args: unknown[]) => {
    (queued.q ??= []).push(args);
  };
  window.plausible = queued;
  return queued;
}

function scalarProps(props: EventProps): PlausibleProps {
  return Object.fromEntries(
    Object.entries(props).filter((entry): entry is [string, EventPrimitive] => {
      const value = entry[1];
      return (
        value === undefined ||
        ["string", "number", "boolean"].includes(typeof value)
      );
    }),
  );
}

export function setAnalyticsContext(props: PlausibleProps): void {
  analyticsContext = { ...props };
}

export function currentFunnelAttribution(pathname: string): FunnelAttribution {
  const trafficClass =
    analyticsContext.traffic_class === "release_qa" ||
    analyticsContext.traffic_class === "synthetic"
      ? analyticsContext.traffic_class
      : "natural";
  return {
    trafficClass,
    sourceClass: sourceClassFromEntry(
      analyticsContext.entry_source,
      analyticsContext.entry_medium,
    ),
    landingFamily: landingFamilyFromPath(pathname),
  };
}

export function safePagePath(location: Pick<Location, "pathname">): string {
  return location.pathname?.startsWith("/share/")
    ? "/share"
    : location.pathname || "/";
}

type AttributionContext = {
  entry_source: string;
  entry_medium: string;
  entry_campaign?: string;
  entry_content?: string;
  entry_referrer_host?: string;
  traffic_class: "natural" | "release_qa" | "synthetic";
};

export function trafficClassFromSearch(
  search: string,
): AttributionContext["traffic_class"] {
  const requested = new URLSearchParams(search).get("rt_traffic");
  return requested === "release_qa" || requested === "synthetic"
    ? requested
    : "natural";
}

function cleanDimension(
  value: string | null,
  maxLength = 100,
): string | undefined {
  const cleaned = value
    ?.trim()
    .replace(/[^a-zA-Z0-9._~-]/g, "_")
    .slice(0, maxLength);
  return cleaned || undefined;
}

/**
 * Keep first-touch attribution for the current tab across the Creem redirect.
 * Only allowlisted campaign values and the referrer hostname are retained; no
 * URL path, checkout id, email, query string, or other free-form value is sent.
 */
export function sessionAttribution(
  location: Pick<Location, "search">,
  referrer: string,
): AttributionContext {
  const fallback: AttributionContext = {
    entry_source: "direct",
    entry_medium: "none",
    traffic_class: "natural",
  };
  if (typeof window === "undefined") return fallback;
  try {
    const stored = window.sessionStorage.getItem(ATTRIBUTION_SESSION_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<AttributionContext>;
      return { ...fallback, ...parsed };
    }

    const params = new URLSearchParams(location.search);
    const source = cleanDimension(params.get("utm_source"));
    const medium = cleanDimension(params.get("utm_medium"));
    const campaign = cleanDimension(params.get("utm_campaign"));
    const content = cleanDimension(params.get("utm_content"));
    const trafficClass = trafficClassFromSearch(location.search);
    let referrerHost: string | undefined;
    try {
      referrerHost = referrer
        ? cleanDimension(new URL(referrer).hostname, 120)
        : undefined;
    } catch {
      referrerHost = undefined;
    }
    const context: AttributionContext = {
      entry_source: source ?? (referrerHost || "direct"),
      entry_medium: medium ?? (referrerHost ? "referral" : "none"),
      entry_campaign: campaign,
      entry_content: content,
      entry_referrer_host: referrerHost,
      traffic_class: trafficClass,
    };
    window.sessionStorage.setItem(
      ATTRIBUTION_SESSION_KEY,
      JSON.stringify(context),
    );
    return context;
  } catch {
    return fallback;
  }
}

export function flushPendingGaEvents(): void {
  if (!consentForPage() || !window.gtag) return;
  for (const event of pendingGaEvents.splice(0)) {
    window.gtag("event", event.name, event.props);
  }
}

function emitClientEvent(name: string, props: EventProps): void {
  const plausibleProps = scalarProps(props);
  plausibleClient()(
    name,
    Object.keys(plausibleProps).length ? { props: plausibleProps } : undefined,
  );
  if (window.gtag) {
    window.gtag("event", name, props);
  } else if (
    consentForPage() &&
    pendingGaEvents.length < MAX_PENDING_GA_EVENTS
  ) {
    // Preserve events emitted during hydration while the consented GA script loads.
    pendingGaEvents.push({ name, props });
  }
}

export function trackEvent(name: string, props?: EventProps): void {
  if (!consentForPage()) return;
  const eventProps: EventProps = { ...analyticsContext, ...props };
  emitClientEvent(name, eventProps);
  // Mirror each tool-funnel action onto its canonical GA4 key-conversion event
  // so the funnel is visible in GA4 on every tool path.
  const keyConversion = KEY_CONVERSION_ALIASES[name];
  if (keyConversion) emitClientEvent(keyConversion, eventProps);
}

export function trackEventOncePerSession(
  name: string,
  props?: EventProps,
): void {
  trackEventOncePerSessionWithKey(name, name, props);
}

export function trackEventOncePerSessionWithKey(
  name: string,
  dedupeKey: string,
  props?: EventProps,
): void {
  if (!consentForPage()) return;
  const key = `${SESSION_EVENT_PREFIX}${name}:${dedupeKey}`;
  try {
    if (window.sessionStorage.getItem(key)) return;
    window.sessionStorage.setItem(key, "1");
  } catch {
    // Analytics must never break the product when storage is unavailable.
  }
  trackEvent(name, props);
}

export function trackReturningUse(hasPriorDayLocalResult: boolean): void {
  if (!hasPriorDayLocalResult) return;
  trackEventOncePerSession("second_success_cross_day", {
    signal: "prior_day_local_history",
    outcome: "succeeded",
  });
}

export function failureCategory(message: string, status?: number): string {
  if (status === 429 || /limit|too many/i.test(message)) return "rate_limit";
  if (status === 401 || /sign in|authenticated/i.test(message)) return "auth";
  if (status === 403 || /pro required|upgrade/i.test(message))
    return "entitlement";
  if (status === 409 && /checkout|plan|payment/i.test(message))
    return "checkout_in_progress";
  if (
    status === 400 ||
    /invalid|unsupported|private|deleted|fetch/i.test(message)
  ) {
    return "invalid_source";
  }
  if (status === 413 || /too (large|long)|over 5 min/i.test(message))
    return "size_or_duration";
  if (status === 415 || /file type|file contents/i.test(message))
    return "file_format";
  if (status === 422 || /verify.*duration/i.test(message))
    return "duration_unknown";
  if (status && status >= 500) return "provider_or_server";
  if (/reach|network|service/i.test(message)) return "network";
  return "unknown";
}
