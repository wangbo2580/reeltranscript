import { getEnv } from "@/server/env";
import { errorJson, json } from "@/server/http";
import { currentUser, isPro } from "@/server/auth";
import { createCheckout, CreemError } from "@/server/creem";
import { hasActiveOrPendingPurchase, recordCheckoutAttempt } from "@/server/billing";

export const dynamic = "force-dynamic";

// Body: { plan: 'monthly' | 'annual' }
// Requires login. The client only picks a plan; the server maps it to a Creem
// product id (never trusts a client-supplied product id) and carries our userId
// in metadata so the webhook can upgrade the right account.
export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to upgrade.", 401);
  if (isPro(user) || (await hasActiveOrPendingPurchase(env, user.id))) {
    return errorJson("This account already has an active plan or a checkout in progress.", 409);
  }

  const body = (await req.json().catch(() => null)) as { plan?: string } | null;
  const plan = body?.plan;
  if (plan !== "monthly" && plan !== "annual") return errorJson("Unknown plan.", 400);

  const productId = plan === "monthly" ? env.CREEM_PRODUCT_MONTHLY : env.CREEM_PRODUCT_ANNUAL;
  if (!productId || productId.startsWith("PLACEHOLDER")) {
    return errorJson("Subscriptions are not configured yet.", 503);
  }

  const requestId = crypto.randomUUID();
  try {
    const { id, checkoutUrl } = await createCheckout(env, {
      productId,
      requestId,
      successUrl: `${env.APP_ORIGIN}/pro/success`,
      email: user.email,
      metadata: { userId: user.id, plan },
    });
    await recordCheckoutAttempt(env, { userId: user.id, plan, requestId, checkoutId: id });
    return json({ checkoutUrl });
  } catch (err) {
    console.error("creem checkout error", err);
    const status = err instanceof CreemError && err.status === 503 ? 503 : 502;
    return errorJson("Couldn't start checkout. Please try again.", status);
  }
}
