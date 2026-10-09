import { currentUser, isPro } from "@/server/auth";
import {
  findLatestPendingCheckout,
  getCheckoutRecoveryPrompt,
  markProviderCheckoutExpired,
  markStaleCheckoutEngagement,
  parseCheckoutAbandonmentReason,
  reconcileCheckout,
  recordCheckoutAbandonmentReason,
} from "@/server/billing";
import { getCreemCheckout } from "@/server/creem";
import { getEnv } from "@/server/env";
import { json } from "@/server/http";
import { recordFunnelEvent, recordMetricSafely } from "@/server/metrics";

export const dynamic = "force-dynamic";

const REQUEST_ID_RE = /^rt_[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const PRIVATE_HEADERS = {
  "cache-control": "private, no-store, max-age=0",
  "x-robots-tag": "noindex, nofollow, noarchive",
};

export async function GET(req: Request): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return json({ authenticated: false, recovery: null }, 401, PRIVATE_HEADERS);
  if (isPro(user)) return json({ authenticated: true, recovery: null }, 200, PRIVATE_HEADERS);

  const includeOpen = new URL(req.url).searchParams.get("recent") === "1";
  if (includeOpen) {
    const pending = await findLatestPendingCheckout(env, user.id);
    if (pending?.checkoutId) {
      try {
        const checkout = await getCreemCheckout(env, pending.checkoutId);
        if (checkout.status === "completed") {
          const reconciled = await reconcileCheckout(env, checkout, user.id);
          if (reconciled) {
            return json({ authenticated: true, recovery: null, completed: true }, 200, PRIVATE_HEADERS);
          }
        } else if (checkout.status === "expired") {
          await markProviderCheckoutExpired(env, pending.requestId);
        }
      } catch (error) {
        console.error("creem recent checkout refresh failed", {
          reason: error instanceof Error ? error.message : "unknown",
        });
      }
    }
  }

  const newlyAbandoned = await markStaleCheckoutEngagement(env, user.id);
  if (newlyAbandoned > 0) {
    await recordMetricSafely(
      recordFunnelEvent(env, {
        platform: "not_applicable",
        provider: "creem",
        loginState: "signed_in",
        workflowMode: "billing",
        event: "checkout_abandoned_24h",
        outcome: "failed",
        reason: "silent_24h",
        eventCount: newlyAbandoned,
      }),
      "checkout_abandoned_24h",
    );
  }
  const recovery = await getCheckoutRecoveryPrompt(env, user.id, includeOpen);
  return json({ authenticated: true, recovery }, 200, PRIVATE_HEADERS);
}

export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return json({ error: "Please sign in again." }, 401, PRIVATE_HEADERS);
  if (isPro(user)) {
    return json({ error: "This account already has Pro access." }, 409, PRIVATE_HEADERS);
  }

  const body = (await req.json().catch(() => null)) as
    | { requestId?: unknown; reason?: unknown }
    | null;
  const requestId = typeof body?.requestId === "string" ? body.requestId : "";
  const reason = parseCheckoutAbandonmentReason(body?.reason);
  if (!REQUEST_ID_RE.test(requestId) || !reason) {
    return json({ error: "Choose one checkout reason." }, 400, PRIVATE_HEADERS);
  }

  const recorded = await recordCheckoutAbandonmentReason(env, {
    userId: user.id,
    requestId,
    reason,
  });
  if (!recorded) {
    return json({ error: "This checkout feedback is no longer available." }, 409, PRIVATE_HEADERS);
  }

  await recordMetricSafely(
    recordFunnelEvent(env, {
      platform: "not_applicable",
      provider: "creem",
      loginState: "signed_in",
      workflowMode: "billing",
      event: "checkout_abandonment_reason",
      outcome: "succeeded",
      reason,
    }),
    "checkout_abandonment_reason",
  );
  return json({ success: true }, 201, PRIVATE_HEADERS);
}
