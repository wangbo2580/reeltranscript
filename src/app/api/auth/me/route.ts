import { getEnv } from "@/server/env";
import { json } from "@/server/http";
import { currentUser, isPro, buildSessionCookie } from "@/server/auth";

export const dynamic = "force-dynamic";

// Returns the current user + plan. Re-issues the session cookie so a plan change
// (e.g. right after a Creem upgrade) is reflected without re-login.
export async function GET(req: Request): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return json({ authenticated: false });

  const pro = isPro(user);
  const cookie = await buildSessionCookie(env, { ...user, plan: pro ? "pro" : "free" });
  return json(
    {
      authenticated: true,
      userId: user.id,
      email: user.email,
      name: user.name,
      plan: pro ? "pro" : "free",
      planKind: user.plan_kind,
      expiresAt: user.plan_expires_at,
    },
    200,
    { "set-cookie": cookie },
  );
}
