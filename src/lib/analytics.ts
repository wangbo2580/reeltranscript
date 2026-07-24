// Lightweight event tracking — queues for Plausible and also emits to GA4 when present.

type EventProps = Record<string, string | number | boolean | undefined>;

type PlausibleFunction = {
  (eventName: string, options?: { props?: EventProps }): void;
  q?: unknown[][];
};

const SESSION_EVENT_PREFIX = "rt_event:";

declare global {
  interface Window {
    plausible?: PlausibleFunction;
    gtag?: (...args: unknown[]) => void;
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

export function trackEvent(name: string, props?: EventProps): void {
  if (typeof window === "undefined") return;
  plausibleClient()(name, props ? { props } : undefined);
  if (window.gtag) window.gtag("event", name, props ?? {});
}

export function trackEventOncePerSession(name: string, props?: EventProps): void {
  if (typeof window === "undefined") return;
  const key = `${SESSION_EVENT_PREFIX}${name}`;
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
