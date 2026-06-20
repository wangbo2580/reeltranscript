import { getEnv } from "@/server/env";
import { errorJson, json } from "@/server/http";
import { currentUser, isPro } from "@/server/auth";
import { createSubscription } from "@/server/paypal";
import { hasActiveOrPendingPurchase, recordPendingPurchase } from "@/server/billing";

export const dynamic = "force-dynamic";

// Body: { plan: 'monthly' | 'annual' }
// Requires login — the user id is carried to PayPal as custom_id so the webhook
// can upgrade the right account. Returns { approveUrl } for the frontend redirect.
export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to upgrade.", 401);
  if (isPro(user) || (await hasActiveOrPendingPurchase(env, user.id))) {
    return errorJson(
      "This account already has an active plan or a checkout in progress.",
      409,
    );
  }

  const body = (await req.json().catch(() => null)) as { plan?: string } | null;
  const plan = body?.plan;

  try {
    if (plan === "monthly" || plan === "annual") {
      const planId =
        plan === "monthly" ? env.PAYPAL_PLAN_MONTHLY : env.PAYPAL_PLAN_ANNUAL;
      if (!planId || planId.startsWith("PLACEHOLDER")) {
        return errorJson("Subscriptions are not configured yet.", 503);
      }
      const { subscriptionId, approveUrl } = await createSubscription(env, planId, user.id);
      await recordPendingPurchase(env, { userId: user.id, plan, subscriptionId });
      return json({ approveUrl });
    }
    return errorJson("Unknown plan.", 400);
  } catch (err) {
    console.error("checkout error", err);
    return errorJson("Couldn't start checkout. Please try again.", 502);
  }
}
