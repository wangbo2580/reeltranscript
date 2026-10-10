import { currentUser, isPro } from "@/server/auth";
import { reconcileCheckout } from "@/server/billing";
import { getCreemCheckout } from "@/server/creem";
import { getEnv } from "@/server/env";
import { errorJson, json } from "@/server/http";
import { getCreditSummary } from "@/server/credits";

export const dynamic = "force-dynamic";

const CHECKOUT_ID_RE = /^[A-Za-z0-9_-]{6,128}$/;

export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in.", 401);

  const body = (await req.json().catch(() => null)) as { checkoutId?: string } | null;
  const checkoutId = typeof body?.checkoutId === "string" ? body.checkoutId.trim() : "";
  let reconciled = false;
  if (CHECKOUT_ID_RE.test(checkoutId)) {
    try {
      const checkout = await getCreemCheckout(env, checkoutId);
      reconciled = await reconcileCheckout(env, checkout, user.id);
    } catch (error) {
      console.error("creem reconcile error", error);
    }
  }

  const fresh = await currentUser(req, env);
  return json({
    plan: fresh && isPro(fresh) ? "pro" : "free",
    reconciled,
    credits: await getCreditSummary(env, user.id),
  });
}
