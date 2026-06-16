import { getEnv } from "@/server/env";
import { json } from "@/server/http";
import { verifyLicense } from "@/server/license";

export const dynamic = "force-dynamic";

// The app calls this when the user pastes a license key, to confirm it's valid
// and persist it locally. Also usable by the /pro/success page after checkout.
async function check(env: ReturnType<typeof getEnv>, key: string) {
  const license = await verifyLicense(env, key);
  if (!license) return json({ valid: false }, 200);
  return json({
    valid: true,
    plan: license.plan,
    expiresAt: license.expiresAt,
  });
}

export async function GET(req: Request): Promise<Response> {
  const env = getEnv();
  const key = new URL(req.url).searchParams.get("key")?.trim() || "";
  return check(env, key);
}

export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const body = (await req.json().catch(() => null)) as { key?: string } | null;
  return check(env, body?.key?.trim() || "");
}
