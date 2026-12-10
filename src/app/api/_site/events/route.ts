import { getEnv } from "@/server/env";
import { errorJson, json } from "@/server/http";
import {
  SERVER_ONLY_EVENT_NAMES,
  parseSiteEventInput,
  recordSiteEvent,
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

    const id = await recordSiteEvent(env, parsed.value);
    return json({ success: true, id }, 201, { "cache-control": "no-store" });
  } catch (error) {
    // Resilient by contract: a write that cannot land is logged and answered
    // 2xx, never a 4xx for a valid body and never a 5xx the caller must retry.
    console.error("site event insert failed", error);
    return json({ success: false }, 202, { "cache-control": "no-store" });
  }
}
