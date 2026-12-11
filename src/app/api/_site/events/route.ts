import { getEnv } from "@/server/env";
import { errorJson, json } from "@/server/http";
import {
  SERVER_ONLY_EVENT_NAMES,
  listRecentSiteEvents,
  parseSiteEventInput,
  pruneOldSiteEvents,
  recordSiteEvent,
  siteEventRateLimited,
} from "@/server/site-events";

export const dynamic = "force-dynamic";
// Node.js runtime is the correct one for OpenNext/Cloudflare: the Worker runs
// route handlers with nodejs_compat, and this handler must never be built for
// the edge runtime.
export const runtime = "nodejs";

const MAX_BODY_BYTES = 4_000;

export async function POST(req: Request): Promise<Response> {
  // Measurement is fire-and-forget for the caller: refused payloads answer 4xx
  // before any write, and everything after validation (env read, D1 insert) is
  // wrapped so this endpoint can never throw a 5xx at the page, the QA probe,
  // or the keepalive beacon.
  try {
    const env = getEnv();
    const expectedOrigin = new URL(env.APP_ORIGIN).origin;
    const origin = req.headers.get("origin");
    if (origin && origin !== expectedOrigin) {
      return new Response(null, { status: 403 });
    }

    const declaredLength = Number(req.headers.get("content-length") || "0");
    if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
      return errorJson("Site event is too large.", 413);
    }

    let input: unknown;
    try {
      input = await req.json();
    } catch {
      return errorJson("Invalid site event payload.", 400);
    }

    // Everything is validated before any insert, so invalid payloads never add rows.
    const parsed = parseSiteEventInput(input);
    if (!parsed.ok) return errorJson(parsed.error, 400);

    // Payment events belong to the Worker alone: the billing routes and the
    // payment webhook write purchase/refund/checkout_started/checkout_completed
    // straight into shipsite_events with 'evs_' ids. A page-reported payment is
    // no payment, so the browser endpoint refuses these names with a 400 and
    // stores nothing.
    if (SERVER_ONLY_EVENT_NAMES.has(parsed.value.name)) {
      return errorJson("Event name is reserved for server-side reporting.", 400);
    }

    // Per-visitor flood control, placed last before the write so a QA probe
    // of a reserved name still gets its pinned 400 regardless of rate state.
    // The probe names its visit with x-shipsite-qa-visit; other visitors are
    // keyed by the edge client IP.
    const visitor =
      req.headers.get("x-shipsite-qa-visit") ||
      req.headers.get("cf-connecting-ip") ||
      "";
    if (siteEventRateLimited(visitor)) {
      return errorJson("Too many site events from this visitor.", 429);
    }

    const id = await recordSiteEvent(env, parsed.value);
    // Lazy retention: pruneOldSiteEvents samples itself and swallows its own
    // errors, so this stays fire-and-forget on the report path.
    void pruneOldSiteEvents(env);
    return json({ success: true, id }, 201, { "cache-control": "no-store" });
  } catch (error) {
    // Resilient by contract: a write that cannot land is logged and answered
    // 2xx, never a 4xx for a valid body and never a 5xx the caller must retry.
    console.error("site event insert failed", error);
    return json({ success: false }, 202, { "cache-control": "no-store" });
  }
}

const DEFAULT_RECENT_LIMIT = 50;
const MAX_RECENT_LIMIT = 200;

/**
 * GET /api/_site/events — the owner's panel feed: the most recent
 * shipsite_events rows, newest first. Bounded with ?limit= (1-200, default
 * 50) and optionally filtered with ?name=<snake_case event>. Browser callers
 * must be same-origin; any failure degrades to an empty list, never a 5xx.
 */
export async function GET(req: Request): Promise<Response> {
  try {
    const env = getEnv();
    const expectedOrigin = new URL(env.APP_ORIGIN).origin;
    const origin = req.headers.get("origin");
    if (origin && origin !== expectedOrigin) {
      return new Response(null, { status: 403 });
    }

    const url = new URL(req.url);
    const requestedLimit = Number(url.searchParams.get("limit") || "");
    const limit =
      Number.isFinite(requestedLimit) && requestedLimit >= 1
        ? Math.min(Math.floor(requestedLimit), MAX_RECENT_LIMIT)
        : DEFAULT_RECENT_LIMIT;
    const name = url.searchParams.get("name") ?? undefined;

    const events = await listRecentSiteEvents(env, { limit, name });
    return json({ events }, 200, { "cache-control": "no-store" });
  } catch (error) {
    console.error("site event list failed", error);
    return json({ events: [] }, 200, { "cache-control": "no-store" });
  }
}
