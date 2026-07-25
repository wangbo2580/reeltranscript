import { SUBSCRIPTIONS_AVAILABLE } from "@/lib/site";
import { currentUser, isPro } from "@/server/auth";
import {
  attachProviderCheckout,
  createPendingCheckout,
  hasActiveOrPendingPurchase,
  markCheckoutFailed,
  type PaidPlan,
} from "@/server/billing";
import { createCreemCheckout } from "@/server/creem";
import { getEnv } from "@/server/env";
import { errorJson, json } from "@/server/http";

export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  if (!SUBSCRIPTIONS_AVAILABLE) {
    return errorJson("Subscription checkout is being connected. Please check back soon.", 503);
  }

  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to upgrade.", 401);
  if (isPro(user) || (await hasActiveOrPendingPurchase(env, user.id))) {
    return errorJson("This account already has a plan or checkout in progress.", 409);
  }

  const body = (await req.json().catch(() => null)) as { plan?: string } | null;
  if (body?.plan !== "monthly" && body?.plan !== "annual") {
    return errorJson("Unknown plan.", 400);
  }
  const plan: PaidPlan = body.plan;
  const productId =
    plan === "monthly" ? env.CREEM_PRODUCT_MONTHLY : env.CREEM_PRODUCT_ANNUAL;
  if (!productId || productId.startsWith("PLACEHOLDER")) {
    return errorJson("Subscriptions are not configured yet.", 503);
  }

  const requestId = await createPendingCheckout(env, { userId: user.id, plan, productId });
  try {
    const checkout = await createCreemCheckout(env, {
      productId,
      requestId,
      userId: user.id,
      email: user.email,
      plan,
    });
    await attachProviderCheckout(env, requestId, checkout.checkoutId);
    return json({ checkoutUrl: checkout.checkoutUrl });
  } catch (error) {
    await markCheckoutFailed(env, requestId);
    console.error("creem checkout error", error);
    return errorJson("Couldn't start checkout. Please try again.", 502);
  }
}
