import { getEnv, intVar } from "@/server/env";
import { clientIp, json } from "@/server/http";
import { dailyUsed } from "@/server/ratelimit";
import { currentUser, isPro } from "@/server/auth";
import {
  monthlyUsed,
  PRO_MONTHLY_LIMIT,
  PRO_MONTHLY_MINUTE_LIMIT,
  PRO_MONTHLY_SECOND_LIMIT,
} from "@/server/usage";

export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);

  if (user && isPro(user)) {
    const used = await monthlyUsed(env, user.id);
    return json({
      plan: "pro",
      pro: true,
      monthlyLimit: PRO_MONTHLY_LIMIT,
      usedThisMonth: used.count,
      remaining: Math.max(0, PRO_MONTHLY_LIMIT - used.count),
      monthlyMinuteLimit: PRO_MONTHLY_MINUTE_LIMIT,
      usedSecondsThisMonth: used.durationSeconds,
      remainingSeconds: Math.max(0, PRO_MONTHLY_SECOND_LIMIT - used.durationSeconds),
      expiresAt: user.plan_expires_at,
    });
  }

  const limit = intVar(env.FREE_DAILY_LIMIT, 3);
  const used = await dailyUsed(env, clientIp(req));
  return json({
    plan: "free",
    pro: false,
    dailyLimit: limit,
    usedToday: used,
    remaining: Math.max(0, limit - used),
  });
}
