import { parseSocialUrl } from "@/lib/media-url";
export function resetAt(period: "day" | "month", now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + (period === "month" ? 1 : 0),
    period === "month" ? 1 : now.getUTCDate() + 1)).toISOString();
}

type Plan = { pro: boolean; jobs: number; seconds: number; credits: number; freeMax: number; hardMax: number };
export function estimate(items: unknown[], plan: Plan) {
  const seen = new Set<string>();
  let { jobs, seconds, credits } = plan;
  const cap = plan.pro ? 10 : 3;
  const rows = items.map((input, index) => {
    const item = input as { url?: unknown; durationSec?: unknown; saved?: boolean } | null;
    const url = typeof item?.url === "string" ? item.url.trim() : "";
    if (!parseSocialUrl(url)) return { index, state: "invalid" };
    const canonical = new URL(url);
    canonical.hash = "";
    for (const key of [...canonical.searchParams.keys()]) {
      if (/^(utm_|fbclid$|igsh$)/i.test(key)) canonical.searchParams.delete(key);
    }
    if (seen.has(canonical.href)) return { index, state: "duplicate" };
    seen.add(canonical.href);
    if (item?.saved === true) return { index, state: "reuse" };
    const duration = item?.durationSec;
    if (typeof duration !== "number" || !Number.isFinite(duration) || duration <= 0)
      return { index, state: "duration_required" };
    if (duration > plan.hardMax) return { index, state: "too_long", seconds: Math.ceil(duration) };
    const sec = Math.ceil(duration);
    if (jobs > 0 && sec <= seconds && (plan.pro || sec <= plan.freeMax)) {
      jobs--;
      if (plan.pro) seconds -= sec;
      return { index, state: plan.pro ? "pro" : "free", seconds: sec };
    }
    const minutes = Math.ceil(sec / 60);
    if (plan.pro && (items.length !== 1 || credits < minutes))
      return { index, state: jobs <= 0 ? "monthly_job_limit" : "monthly_minute_limit", seconds: sec };
    if (credits < minutes) return { index, state: "insufficient", minutes, seconds: sec };
    credits -= minutes;
    return { index, state: "confirm_credits", minutes, seconds: sec };
  });
  return { cap, overLimit: items.length > cap, rows, estimatedMinutes: plan.credits - credits };
}
