import { getEnv, intVar } from "@/server/env";
import { clientIp, json } from "@/server/http";
import { dailyUsed } from "@/server/ratelimit";
import { verifyLicense } from "@/server/license";

export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const env = getEnv();
  const licenseKey = req.headers.get("x-license-key")?.trim() || "";
  const license = licenseKey ? await verifyLicense(env, licenseKey) : null;

  if (license) {
    return json({
      plan: license.plan,
      pro: true,
      monthlyLimit: 300,
      expiresAt: license.expiresAt,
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
