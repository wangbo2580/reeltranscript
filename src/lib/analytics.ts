// Lightweight event tracking — queues for Plausible and also emits to GA4 when present.

type EventPrimitive = string | number | boolean | undefined;
type EcommerceItem = Record<string, EventPrimitive>;
export type EventProps = Record<string, EventPrimitive | EcommerceItem[]>;
type PlausibleProps = Record<string, EventPrimitive>;

type PlausibleFunction = {
  (eventName: string, options?: { props?: PlausibleProps }): void;
  q?: unknown[][];
};

const SESSION_EVENT_PREFIX = "rt_event:";
const COOKIE_CONSENT_KEY = "rt_cookie_consent";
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

export function trackReturningUse(hasPriorLocalResult: boolean): void {
  if (!hasPriorLocalResult) return;
  trackEventOncePerSession("second_session", { signal: "local_history" });
}

export function failureCategory(message: string, status?: number): string {
  if (status === 429 || /limit|too many/i.test(message)) return "rate_limit";
  if (status === 401 || /sign in|authenticated/i.test(message)) return "auth";
  if (status === 403 || /pro required|upgrade/i.test(message)) return "entitlement";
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
