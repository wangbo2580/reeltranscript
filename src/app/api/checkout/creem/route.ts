import { SUBSCRIPTIONS_AVAILABLE } from "@/lib/site";
import { currentUser, isPro } from "@/server/auth";
import {
  attachProviderCheckout,
  checkoutMatchesLocalPending,
  createPendingCheckout,
  failUnattachedCheckoutIfStale,
  findLatestPendingCheckout,
  hasActivePurchase,
  markCheckoutFailed,
  markCheckoutResumed,
  markProviderCheckoutExpired,
  markStaleCheckoutEngagement,
  reconcileCheckout,
  updateCheckoutUrl,
  type CheckoutPlan,
} from "@/server/billing";
import { createCreemCheckout, getCreemCheckout } from "@/server/creem";
import { getEnv } from "@/server/env";
import { errorJson, json } from "@/server/http";
import { recordFunnelEvent, recordMetricSafely } from "@/server/metrics";
import {
  FUNNEL_ATTRIBUTION_HEADER,
  parseFunnelAttributionHeader,
  type FunnelAttribution,
} from "@/lib/funnel-attribution";

export const dynamic = "force-dynamic";

const MAX_PENDING_CHECKOUTS_TO_INSPECT = 8;

function recordCheckoutMetric(
  env: ReturnType<typeof getEnv>,
  event: "checkout_created" | "checkout_resumed" | "checkout_failed",
  outcome: "succeeded" | "failed",
  reason = "none",
  attribution?: FunnelAttribution,
): Promise<void> {
  return recordMetricSafely(
    recordFunnelEvent(env, {
      platform: "not_applicable",
      provider: "creem",
      loginState: "signed_in",
      workflowMode: "billing",
      event,
      outcome,
      reason,
      attribution,
    }),
    event,
  );
}

async function resolveExistingCheckout(
  env: ReturnType<typeof getEnv>,
  userId: string,
  requestedPlan: CheckoutPlan,
): Promise<Response | null> {
  for (let attempt = 0; attempt < MAX_PENDING_CHECKOUTS_TO_INSPECT; attempt += 1) {
    const existing = await findLatestPendingCheckout(env, userId, requestedPlan);
    if (!existing) return null;

    if (!existing.checkoutId) {
      if (await failUnattachedCheckoutIfStale(env, existing.requestId)) continue;
      return errorJson("Your secure checkout is still being prepared. Please try again in a moment.", 409, {
        code: "checkout_preparing",
        retryAfterSeconds: 2,
      });
    }

    let checkout;
    try {
      checkout = await getCreemCheckout(env, existing.checkoutId);
    } catch (error) {
      if (existing.checkoutUrl) {
        if (existing.plan !== requestedPlan) {
          return errorJson("A different plan is already ready for payment.", 409, {
            code: "checkout_plan_conflict",
            existingPlan: existing.plan,
          });
        }
        await markCheckoutResumed(env, existing.requestId);
        await recordCheckoutMetric(
          env,
          "checkout_resumed",
          "succeeded",
          "cached_provider_url",
          existing.attribution,
        );
        return json({ checkoutUrl: existing.checkoutUrl, checkoutId: existing.checkoutId, plan: existing.plan, resumed: true });
      }
      console.error("creem checkout recovery lookup failed", {
        reason: error instanceof Error ? error.message : "unknown",
      });
      await recordCheckoutMetric(
        env,
        "checkout_failed",
        "failed",
        "provider_lookup",
        existing.attribution,
      );
      return errorJson("We couldn't reopen the secure checkout. Please try again shortly.", 502, {
        code: "checkout_recovery_unavailable",
      });
    }

    if (checkout.status === "expired") {
      await markProviderCheckoutExpired(env, existing.requestId);
      continue;
    }
    if (checkout.status === "completed") {
      const reconciled = await reconcileCheckout(env, checkout, userId);
      if (!reconciled) {
        await recordCheckoutMetric(
          env,
          "checkout_failed",
          "failed",
          "completed_mismatch",
          existing.attribution,
        );
        return errorJson("Payment needs support review before access can be changed.", 409, {
          code: "checkout_confirmation_mismatch",
        });
      }
      return json({
        completed: true,
        redirectUrl: `/pro/success?purchase=${encodeURIComponent(existing.plan)}&checkout_id=${encodeURIComponent(existing.checkoutId)}`,
      });
    }
    if (!checkoutMatchesLocalPending(checkout, userId, existing, env.CREEM_MODE)) {
      await recordCheckoutMetric(
        env,
        "checkout_failed",
        "failed",
        "pending_mismatch",
        existing.attribution,
      );
      return errorJson("The existing checkout could not be safely matched to this account.", 409, {
        code: "checkout_recovery_mismatch",
      });
    }

    const checkoutUrl = checkout.checkout_url ?? existing.checkoutUrl;
    if (!checkoutUrl) {
      await recordCheckoutMetric(
        env,
        "checkout_failed",
        "failed",
        "missing_checkout_url",
        existing.attribution,
      );
      return errorJson("Creem did not return a checkout link. Please try again shortly.", 502, {
        code: "checkout_recovery_unavailable",
      });
    }
    if (existing.plan !== requestedPlan) {
      return errorJson("A different plan is already ready for payment.", 409, {
        code: "checkout_plan_conflict",
        existingPlan: existing.plan,
      });
    }

    if (checkoutUrl !== existing.checkoutUrl) {
      await updateCheckoutUrl(env, existing.requestId, checkoutUrl);
    }
    await markCheckoutResumed(env, existing.requestId);
    await recordCheckoutMetric(
      env,
      "checkout_resumed",
      "succeeded",
      "none",
      existing.attribution,
    );
    return json({ checkoutUrl, checkoutId: existing.checkoutId, plan: existing.plan, resumed: true });
  }

  await recordCheckoutMetric(env, "checkout_failed", "failed", "pending_history_limit");
  return errorJson("Too many unfinished checkouts need support review.", 409, {
    code: "checkout_history_review",
  });
}

export async function POST(req: Request): Promise<Response> {
  if (!SUBSCRIPTIONS_AVAILABLE) {
    return errorJson("Subscription checkout is being connected. Please check back soon.", 503);
  }

  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to upgrade.", 401);
  const body = (await req.json().catch(() => null)) as { plan?: string } | null;
  if (
    body?.plan !== "monthly" &&
    body?.plan !== "annual" &&
    body?.plan !== "credits_200"
  ) {
    return errorJson("Unknown plan.", 400);
  }
  const plan: CheckoutPlan = body.plan;
  if (plan !== "credits_200" && (isPro(user) || (await hasActivePurchase(env, user.id)))) {
    return errorJson("This account already has Pro or a payment being confirmed.", 409, {
      code: "already_paid_or_confirming",
    });
  }
  const attribution = parseFunnelAttributionHeader(
    req.headers.get(FUNNEL_ATTRIBUTION_HEADER),
  );
  const productId =
    plan === "monthly"
      ? env.CREEM_PRODUCT_MONTHLY
      : plan === "annual"
        ? env.CREEM_PRODUCT_ANNUAL
        : env.CREEM_PRODUCT_CREDITS;
  if (!productId || productId.startsWith("PLACEHOLDER") || productId.startsWith("PENDING_")) {
    return errorJson(
      plan === "credits_200"
        ? "The one-time credit pack is being connected. Please check back soon."
        : "Subscriptions are not configured yet.",
      503,
    );
  }
  await recordMetricSafely(
    recordFunnelEvent(env, {
      platform: "not_applicable",
      provider: "creem",
      loginState: "signed_in",
      workflowMode: "billing",
      event: "checkout_started",
      outcome: "started",
      attribution,
    }),
    "checkout_started",
  );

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
  const recovered = await resolveExistingCheckout(env, user.id, plan);
  if (recovered) return recovered;

  const requestId = await createPendingCheckout(env, {
    userId: user.id,
    plan,
    productId,
    attribution,
  });
  if (!requestId) {
    const raced = await resolveExistingCheckout(env, user.id, plan);
    return raced ?? errorJson("Your secure checkout is still being prepared. Please try again.", 409, {
      code: "checkout_preparing",
      retryAfterSeconds: 2,
    });
  }
  try {
    const checkout = await createCreemCheckout(env, {
      productId,
      requestId,
      userId: user.id,
      email: user.email,
      plan,
    });
    await attachProviderCheckout(env, requestId, checkout.checkoutId, checkout.checkoutUrl);
    await recordCheckoutMetric(env, "checkout_created", "succeeded", "none", attribution);
    return json({ checkoutUrl: checkout.checkoutUrl, checkoutId: checkout.checkoutId, plan, resumed: false });
  } catch (error) {
    await markCheckoutFailed(env, requestId);
    await recordCheckoutMetric(env, "checkout_failed", "failed", "provider_create", attribution);
    console.error("creem checkout error", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return errorJson("Couldn't start checkout. Please try again.", 502);
  }
}
