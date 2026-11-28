// Lightweight event tracking — queues for Plausible and also emits to GA4 when present.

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
const COOKIE_CONSENT_KEY = "rt_cookie_consent";
const ATTRIBUTION_SESSION_KEY = "rt_attribution";
const MAX_PENDING_GA_EVENTS = 50;

export const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_ID || "G-GKT8HWPBPM";
export const GA_READY_EVENT = "rt-ga-ready";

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
export function ensureGoogleTagQueue(target: GoogleTagTarget): NonNullable<Window["gtag"]> {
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
      return value === undefined || ["string", "number", "boolean"].includes(typeof value);
    }),
  );
}

function hasAcceptedCookieAnalytics(): boolean {
  try {
    return window.localStorage.getItem(COOKIE_CONSENT_KEY) === "accepted";
  } catch {
    return false;
  }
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
  return location.pathname || "/";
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

function cleanDimension(value: string | null, maxLength = 100): string | undefined {
  const cleaned = value?.trim().replace(/[^a-zA-Z0-9._~-]/g, "_").slice(0, maxLength);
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
      referrerHost = referrer ? cleanDimension(new URL(referrer).hostname, 120) : undefined;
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
    window.sessionStorage.setItem(ATTRIBUTION_SESSION_KEY, JSON.stringify(context));
    return context;
  } catch {
    return fallback;
  }
}

export function flushPendingGaEvents(): void {
  if (typeof window === "undefined" || !window.gtag) return;
  for (const event of pendingGaEvents.splice(0)) {
    window.gtag("event", event.name, event.props);
  }
}

export function trackEvent(name: string, props?: EventProps): void {
  if (typeof window === "undefined") return;
  const eventProps: EventProps = { ...analyticsContext, ...props };
  const plausibleProps = scalarProps(eventProps);
  plausibleClient()(name, Object.keys(plausibleProps).length ? { props: plausibleProps } : undefined);
  if (window.gtag) {
    window.gtag("event", name, eventProps);
  } else if (
    hasAcceptedCookieAnalytics() &&
    pendingGaEvents.length < MAX_PENDING_GA_EVENTS
  ) {
    // Preserve events emitted during hydration while the consented GA script loads.
    pendingGaEvents.push({ name, props: eventProps });
  }
}

export function trackEventOncePerSession(name: string, props?: EventProps): void {
  trackEventOncePerSessionWithKey(name, name, props);
}

export function trackEventOncePerSessionWithKey(
  name: string,
  dedupeKey: string,
  props?: EventProps,
): void {
  if (typeof window === "undefined") return;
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

// ---------------------------------------------------------------------------
// Key tool-funnel conversion events. These three names are the GA4 reporting
// contract for the transcription funnel: submit → success → copy/download.
// They reuse the standard trackEvent channel (Plausible immediately; GA4 as
// soon as the consented gtag tag is available, with the existing pending
// queue covering the hydration gap). Keep the names stable — GA4 explorations,
// conversion definitions, and the unit tests depend on them.
// ---------------------------------------------------------------------------

export const KEY_CONVERSION_EVENT = {
  submitTranscribe: "submit_transcribe",
  transcribeSuccess: "transcribe_success",
  resultCopyOrDownload: "result_copy_or_download",
} as const;

export type KeyConversionEventName =
  (typeof KEY_CONVERSION_EVENT)[keyof typeof KEY_CONVERSION_EVENT];

/**
 * Pure builder for key conversion events so the name and default-parameter
 * contract can be asserted in node unit tests without a browser window.
 */
export function buildKeyConversionEvent(
  name: KeyConversionEventName,
  props: EventProps = {},
): { name: KeyConversionEventName; props: EventProps } {
  return { name, props: { event_category: "tool_funnel", ...props } };
}

function trackKeyConversion(name: KeyConversionEventName, props: EventProps): void {
  const event = buildKeyConversionEvent(name, props);
  trackEvent(event.name, event.props);
}

/** Fired once when a transcription job is actually submitted for processing. */
export function trackSubmitTranscribe(props: EventProps = {}): void {
  trackKeyConversion(KEY_CONVERSION_EVENT.submitTranscribe, {
    outcome: "started",
    ...props,
  });
}

/** Fired once per transcription job that returns a usable result. */
export function trackTranscribeSuccess(props: EventProps = {}): void {
  trackKeyConversion(KEY_CONVERSION_EVENT.transcribeSuccess, {
    outcome: "succeeded",
    ...props,
  });
}

/** Fired once per copy or download of a transcription result. */
export function trackResultCopyOrDownload(
  action: "copy" | "download",
  props: EventProps = {},
): void {
  trackKeyConversion(KEY_CONVERSION_EVENT.resultCopyOrDownload, {
    outcome: "succeeded",
    ...props,
    action,
  });
}

export function failureCategory(message: string, status?: number): string {
  if (status === 429 || /limit|too many/i.test(message)) return "rate_limit";
  if (status === 401 || /sign in|authenticated/i.test(message)) return "auth";
  if (status === 403 || /pro required|upgrade/i.test(message)) return "entitlement";
  if (status === 409 && /checkout|plan|payment/i.test(message)) return "checkout_in_progress";
  if (status === 400 || /invalid|unsupported|private|deleted|fetch/i.test(message)) {
    return "invalid_source";
  }
  if (status === 413 || /too (large|long)|over 5 min/i.test(message)) return "size_or_duration";
  if (status === 415 || /file type|file contents/i.test(message)) return "file_format";
  if (status === 422 || /verify.*duration/i.test(message)) return "duration_unknown";
  if (status && status >= 500) return "provider_or_server";
  if (/reach|network|service/i.test(message)) return "network";
  return "unknown";
}
