// Client reporter for the site's own event record (site_events).
// POSTs one row per event to /api/_site/events exactly when the event happens;
// never batches on page load. The analytics tag ids are read from
// lib/site-config.json (key analyticsTags), the one place this site keeps its
// own settings, and are never hardcoded here.

import siteConfig from "../../lib/site-config.json";

const SITE_EVENTS_ENDPOINT = "/api/_site/events";

/**
 * Key events from operations/analytics/metric-dictionary.md that the site's
 * own record must capture, in addition to page_view.
 */
const KEY_SITE_EVENTS: ReadonlySet<string> = new Set([
  "transcript_submit",
  "resolver_succeeded",
  "resolver_failed",
  "transcription_started",
  "transcription_completed",
  "transcription_failed",
  "analysis_viewed",
  "result_copy",
  "result_download",
  "library_save",
  "library_save_intent",
  "library_return_cross_day",
  "second_success_cross_day",
  "batch_started",
  "batch_completed",
  "batch_paused_for_upgrade",
  "pricing_view",
  "checkout_start",
  "purchase",
  "limit_upgrade_click",
  "paid_workflow_resumed",
]);

type SiteEventProps = Record<string, string | number | boolean | undefined>;

/**
 * The analytics tag ids configured in lib/site-config.json (key analyticsTags)
 * flow into props so the site's own rows keep the same bounded context the
 * client trackers have. Read once from the settings file — not from a window
 * global and not hardcoded.
 */
function analyticsTagsProps(): SiteEventProps {
  const tags: unknown = siteConfig.analyticsTags;
  if (!tags || typeof tags !== "object") return {};
  const props: SiteEventProps = {};
  for (const [key, value] of Object.entries(tags as Record<string, unknown>)) {
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      props[`tag_${key}`] = value;
    }
  }
  return props;
}

function scalarProps(props: Record<string, unknown> | undefined): SiteEventProps {
  if (!props) return {};
  const out: SiteEventProps = {};
  for (const [key, value] of Object.entries(props)) {
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      out[key] = value;
    }
  }
  return out;
}

export function reportSiteEvent(
  name: string,
  props?: Record<string, unknown>,
): void {
  if (typeof window === "undefined") return;
  const payload = {
    name,
    path: window.location.pathname || "/",
    props: { ...analyticsTagsProps(), ...scalarProps(props) },
  };
  // Every recorded event also lands in Clarity: the event itself, then the
  // funnel step under the same name, so Studio can open recordings filtered on
  // one step. Keep both calls literal on window.clarity — no aliasing, no
  // wrapper — so they survive bundling and can be found in the live scripts;
  // the optional call is a no-op wherever the production-only Clarity tag is
  // absent (preview and dev never load it, see Analytics.tsx).
  window.clarity?.("event", name);
  window.clarity?.("set", "funnel_step", name);
  void fetch(SITE_EVENTS_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true,
  })
    .then((response) => {
      // A keepalive fetch whose response is never read stays open, so the page
      // never goes network idle and idle-waiting tools time out; cancel it.
      void response.body?.cancel();
    })
    .catch(() => {
      // Measurement must never break the product; failures are dropped silently.
    });
}

/**
 * page_view is reported once per navigation — including the first load of the
 * document, which is the visit row the live home page records — at the moment
 * the page is shown. The entrance marks the page view that opens a visit: the
 * referrer is empty or another host and the page was not reloaded. Only the
 * referrer's hostname and the address's utm_source are kept, never a full
 * address or anything the visitor gave, and nothing is stored in the browser.
 */
let pageViewReported = false;

export function reportPageView(): void {
  if (typeof window === "undefined") return;
  const props: SiteEventProps = {
    page_path: window.location.pathname || "/",
  };
  if (!pageViewReported) {
    pageViewReported = true;
    let referrerHost: string | undefined;
    try {
      referrerHost = document.referrer
        ? new URL(document.referrer).hostname
        : undefined;
    } catch {
      referrerHost = undefined;
    }
    const sameHost = referrerHost === window.location.hostname;
    const navigation = performance.getEntriesByType(
      "navigation",
    )[0] as PerformanceNavigationTiming | undefined;
    if (navigation?.type !== "reload" && !sameHost) {
      props.entrance = true;
      if (referrerHost) props.referrer = referrerHost;
      const utmSource = new URLSearchParams(window.location.search).get(
        "utm_source",
      );
      if (utmSource) props.utm_source = utmSource;
    }
  }
  reportSiteEvent("page_view", props);
}

type PlausibleFn = (
  name: string,
  options?: { props?: Record<string, unknown> },
) => void;

/**
 * Forwards key events already flowing through the existing analytics layer to
 * site_events at the moment each fires, without touching any call site. A
 * property bridge keeps the wrapper in place even after the real Plausible
 * script replaces the queued stub on window.
 */
export function installSiteEventBridge(): void {
  if (typeof window === "undefined") return;
  const w = window as typeof window & {
    plausible?: PlausibleFn;
    __siteEventsBridgeInstalled?: boolean;
  };
  if (w.__siteEventsBridgeInstalled) return;
  w.__siteEventsBridgeInstalled = true;

  let current: PlausibleFn | undefined = w.plausible;
  const wrapped: PlausibleFn = (name, options) => {
    if (KEY_SITE_EVENTS.has(name)) reportSiteEvent(name, options?.props);
    current?.(name, options);
  };
  Object.defineProperty(w, "plausible", {
    configurable: true,
    get: () => wrapped,
    set: (next: PlausibleFn | undefined) => {
      current = next;
    },
  });
}
