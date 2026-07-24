import { currentUser, isPro } from "@/server/auth";
import { getBillingSummary } from "@/server/billing";
import { getEnv } from "@/server/env";
import { json } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return json({ authenticated: false }, 401);
  return json({ authenticated: true, pro: isPro(user), billing: await getBillingSummary(env, user.id) });
}
