import { issuePreview } from "@/server/media-ticket";
import { getEnv, intVar } from "@/server/env";
import { estimate, resetAt } from "@/server/allowance";
import { getCreditSummary } from "@/server/credits";
import { clientIp, errorJson, json } from "@/server/http";
import { resolveMediaUrl } from "@/server/media";
import { allowDurationLookup, dailyUsed } from "@/server/ratelimit";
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

  const credits = user ? await getCreditSummary(env, user.id) : null;
  if (user && isPro(user)) {
    const used = await monthlyUsed(env, user.id);
    return json({
      plan: "pro", credits, batchLimit: 10, resetAt: resetAt("month"),
      pro: true,
      monthlyLimit: PRO_MONTHLY_LIMIT,
      usedThisMonth: used.count,
      remaining: Math.max(0, PRO_MONTHLY_LIMIT - used.count),
      monthlyMinuteLimit: PRO_MONTHLY_MINUTE_LIMIT,
      usedSecondsThisMonth: used.durationSeconds,
      remainingSeconds: Math.max(0, PRO_MONTHLY_SECOND_LIMIT - used.durationSeconds),
      expiresAt: user.plan_expires_at,
    }, 200, { "cache-control": "private, no-store" });
  }

  const limit = intVar(env.FREE_DAILY_LIMIT, 3);
  const used = await dailyUsed(env, clientIp(req));
  return json({
    plan: "free", credits, batchLimit: 3, resetAt: resetAt("day"),
    pro: false,
    dailyLimit: limit,
    usedToday: used,
    remaining: Math.max(0, limit - used),
  }, 200, { "cache-control": "private, no-store" });
}

// Default preview is read only. A separate, explicit lookup may fetch metadata
// for missing durations. It never runs ASR or reserves a transcription.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { items?: unknown; resolveMissing?: boolean } | null;
  if (!Array.isArray(body?.items) || !body.items.length || body.items.length > 100)
    return errorJson("Provide 1 to 100 sources to preview.", 400);
  const env = getEnv();
  const user = await currentUser(req, env);
  const pro = !!user && isPro(user);
  const used = user && pro ? await monthlyUsed(env, user.id) : null;
  const credits = user ? await getCreditSummary(env, user.id) : null;
  const plan = {
    pro, jobs: used ? PRO_MONTHLY_LIMIT - used.count : intVar(env.FREE_DAILY_LIMIT, 3) - await dailyUsed(env, clientIp(req)),
    seconds: PRO_MONTHLY_SECOND_LIMIT - (used?.durationSeconds ?? 0),
    credits: credits?.availableMinutes ?? 0,
    freeMax: intVar(env.FREE_MAX_DURATION_SEC, 300),
    hardMax: intVar(env.HARD_MAX_DURATION_SEC, 3600),
  };
  const items = body.items.slice();
  const tickets = new Map<number, string>();
  let preview = estimate(items, plan);
  if (body.resolveMissing === true && !preview.overLimit) {
    for (const row of preview.rows) {
      if (row.state !== "duration_required") continue;
      if (!await allowDurationLookup(env, clientIp(req))) break;
      const item = items[row.index];
      try {
        const media = await resolveMediaUrl(env, item.url.trim());
        items[row.index] = { ...item, durationSec: media.durationSec };
        const ticket = await issuePreview(env, user?.id, clientIp(req), item.url.trim(), media);
        if (ticket) tickets.set(row.index, ticket);
      } catch {
        // Leave this row unpriced. Do not expose private resolver details.
      }
    }
    preview = estimate(items, plan);
  }
  return json({
    ...preview,
    rows: preview.rows.map(row => ({ ...row, ticket: tickets.get(row.index) })),
    credits, resetAt: resetAt(pro ? "month" : "day"),
  }, 200, { "cache-control": "private, no-store" });
}
