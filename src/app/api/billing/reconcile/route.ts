import { getEnv } from "@/server/env";
import { errorJson, json } from "@/server/http";
import { currentUser, isPro } from "@/server/auth";
import { getCheckout } from "@/server/creem";
import { reconcileCheckout } from "@/server/billing";

export const dynamic = "force-dynamic";

// Success-page safety net: if the webhook is delayed, fetch the checkout from
// Creem server-side and grant from it — only for the signed-in user, never from
// browser query params. Returns the user's current plan either way.
const CHECKOUT_ID_RE = /^[A-Za-z0-9_-]{6,128}$/;

export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in.", 401);

  const body = (await req.json().catch(() => null)) as { checkoutId?: string } | null;
  const checkoutId = typeof body?.checkoutId === "string" ? body.checkoutId.trim() : "";

  if (CHECKOUT_ID_RE.test(checkoutId)) {
    try {
      const checkout = await getCheckout(env, checkoutId);
      await reconcileCheckout(env, checkout, user.id);
    } catch (err) {
      console.error("creem reconcile error", err);
    }
  }

  const fresh = await currentUser(req, env);
  return json({ plan: fresh && isPro(fresh) ? "pro" : "free" });
}
