import { getEnv } from "@/server/env";
import { errorJson, json } from "@/server/http";
import { currentUser } from "@/server/auth";
import { createBillingPortalLink } from "@/server/creem";

export const dynamic = "force-dynamic";

// Returns a short-lived Creem Customer Portal link for the signed-in user's own
// customer id (looked up server-side — never taken from the client).
export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in.", 401);

  const row = await env.DB.prepare(`SELECT creem_customer_id FROM users WHERE id = ?1`)
    .bind(user.id)
    .first<{ creem_customer_id: string | null }>();
  const customerId = row?.creem_customer_id;
  if (!customerId) return errorJson("No billing account yet. Purchase Pro first.", 404);

  try {
    const url = await createBillingPortalLink(env, customerId);
    return json({ url });
  } catch (err) {
    console.error("creem portal error", err);
    return errorJson("Couldn't open the billing portal. Please try again.", 502);
  }
}
