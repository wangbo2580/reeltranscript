import { getEnv } from "@/server/env";
import { errorJson, json } from "@/server/http";
import { createSubscription, createOrder } from "@/server/paypal";

export const dynamic = "force-dynamic";

// Body: { plan: 'monthly' | 'annual' | 'lifetime' }
// Returns { approveUrl } — the frontend redirects the buyer there.
export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const body = (await req.json().catch(() => null)) as { plan?: string } | null;
  const plan = body?.plan;

  try {
    if (plan === "monthly" || plan === "annual") {
      const planId =
        plan === "monthly" ? env.PAYPAL_PLAN_MONTHLY : env.PAYPAL_PLAN_ANNUAL;
      if (!planId || planId.startsWith("PLACEHOLDER")) {
        return errorJson("Subscriptions are not configured yet.", 503);
      }
      const { approveUrl } = await createSubscription(env, planId);
      return json({ approveUrl });
    }
    if (plan === "lifetime") {
      const { approveUrl } = await createOrder(env, env.PRICE_LIFETIME || "149.00");
      return json({ approveUrl });
    }
    return errorJson("Unknown plan.", 400);
  } catch (err) {
    console.error("checkout error", err);
    return errorJson("Couldn't start checkout. Please try again.", 502);
  }
}
