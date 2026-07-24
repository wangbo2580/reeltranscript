import { currentUser } from "@/server/auth";
import { getBillingSummary } from "@/server/billing";
import { createCustomerPortal } from "@/server/creem";
import { getEnv } from "@/server/env";
import { errorJson, json } from "@/server/http";

export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to manage billing.", 401);
  const billing = await getBillingSummary(env, user.id);
  if (!billing.customerId) return errorJson("No billing account was found.", 404);

  try {
    const portalUrl = await createCustomerPortal(env, billing.customerId);
    return json({ portalUrl });
  } catch (error) {
    console.error("creem portal error", error);
    return errorJson("Couldn't open billing management. Please try again.", 502);
  }
}
