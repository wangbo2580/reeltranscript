import type { AppEnv } from "./env";
import { intVar } from "./env";

/**
 * RapidAPI (social-download-all-in-one) is a metered monthly plan — the entry
 * tier is 6,000 resolves/month. Two facts shape how we spend it:
 *
 *   - Instagram and Facebook have NO alternative provider. If the budget is
 *     gone, those platforms are simply down.
 *   - TikTok has a free fallback (tikwm), but production evidence shows the
 *     metered RapidAPI resolver is materially more reliable. TikTok may use it
 *     while the shared budget is healthy, then falls back to tikwm after the
 *     protection threshold.
 *
 * So the shedding order is deliberate: drop the TikTok fallback first, keep
 * Instagram/Facebook alive to the last call.
 */

/** Above this share of the monthly quota, TikTok stops using RapidAPI. */
export const TIKTOK_RAPIDAPI_SHED_RATIO = 0.8;

export const DEFAULT_RAPIDAPI_MONTHLY_QUOTA = 6000;

export type RapidApiBudget = {
  used: number;
  quota: number;
  /** used / quota, 0 when the quota is unset or non-positive. */
  ratio: number;
  /** TikTok may use RapidAPI while the shared budget remains healthy. */
  allowTikTokRapidApi: boolean;
  /** Budget is gone — even Instagram/Facebook must stop. */
  exhausted: boolean;
  /** The budget read failed and we defaulted to permissive values. */
  degraded: boolean;
};

/**
 * First day of the current RapidAPI billing period, as `YYYY-MM-DD` so it can be
 * compared directly against the `day` column metrics.ts writes (also UTC).
 *
 * RapidAPI resets quota on the subscription anniversary, NOT on the 1st. Counting
 * per calendar month would zero our counter on the 1st while the real quota is
 * still part-spent — a window where we happily wave through calls the plan has
 * already used up. `RAPIDAPI_CYCLE_DAY` is that anniversary day.
 *
 * Clamped to 1..28 so every month actually has the day.
 */
export function billingPeriodStart(now: Date, cycleDay: number): string {
  const day = Math.min(Math.max(Number.isFinite(cycleDay) ? cycleDay : 1, 1), 28);
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  // Before this month's reset day, we are still inside the period that opened last month.
  const start =
    now.getUTCDate() >= day
      ? new Date(Date.UTC(year, month, day))
      : new Date(Date.UTC(year, month - 1, day));
  return start.toISOString().slice(0, 10);
}

export function evaluateBudget(used: number, quota: number, degraded = false): RapidApiBudget {
  const safeUsed = Number.isFinite(used) && used > 0 ? used : 0;
  const ratio = quota > 0 ? safeUsed / quota : 0;
  return {
    used: safeUsed,
    quota,
    ratio,
    allowTikTokRapidApi: quota <= 0 || ratio < TIKTOK_RAPIDAPI_SHED_RATIO,
    exhausted: quota > 0 && safeUsed >= quota,
    degraded,
  };
}

/**
 * Month-to-date RapidAPI resolver attempts, from the metrics table we already
 * write on every resolve. Counts *attempts*, not successes — a failed call still
 * consumes plan quota.
 *
 * Reads are best-effort: if D1 is unavailable we fail OPEN (transcription keeps
 * working) rather than taking the product down to protect a $2 plan. The
 * `degraded` flag is logged so this never fails silently.
 */
export async function rapidApiBudget(env: AppEnv, now = new Date()): Promise<RapidApiBudget> {
  const quota = intVar(env.RAPIDAPI_MONTHLY_QUOTA, DEFAULT_RAPIDAPI_MONTHLY_QUOTA);
  const periodStart = billingPeriodStart(now, intVar(env.RAPIDAPI_CYCLE_DAY, 1));
  try {
    const row = await env.DB.prepare(
      `SELECT COALESCE(SUM(resolver_attempts), 0) AS used
         FROM operational_metrics
        WHERE provider = 'rapidapi' AND day >= ?1`,
    )
      .bind(periodStart)
      .first<{ used: number }>();
    return evaluateBudget(Number(row?.used ?? 0), quota);
  } catch (error) {
    console.warn("rapidapi budget read failed; failing open", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return evaluateBudget(0, quota, true);
  }
}

// ---------------------------------------------------------------------------
// Free-tier transcription policy. FREE_DAILY_LIMIT (default 3 per UTC day) and
// FREE_MAX_DURATION_SEC (default 300s / 5 min) are enforced server-side in
// /api/transcribe: the daily counter itself lives in ratelimit.ts (atomic D1),
// while the policy below owns the limits and the structured upgrade responses.
// Pro subscribers and signed-in users paying with minute credits (billing.ts /
// credits.ts paths) never enter the free gate, so these outcomes are free-only.
// ---------------------------------------------------------------------------

export const DEFAULT_FREE_DAILY_LIMIT = 3;
export const DEFAULT_FREE_MAX_DURATION_SEC = 300;
/** Upgrade destination shared with the pricing page. */
export const PRICING_ANCHOR = "/#pricing";
/** Upgrade offer shown by both free-gate rejections; matches live pricing. */
export const FREE_UPGRADE_OFFER =
  "a 200-minute pack for $4.99, or Pro for $8/month or $59/year";

export type FreeTierLimits = { dailyLimit: number; maxDurationSec: number };

export function freeTierLimits(env: AppEnv): FreeTierLimits {
  return {
    dailyLimit: intVar(env.FREE_DAILY_LIMIT, DEFAULT_FREE_DAILY_LIMIT),
    maxDurationSec: intVar(env.FREE_MAX_DURATION_SEC, DEFAULT_FREE_MAX_DURATION_SEC),
  };
}

export type FreeQuotaReason = "free_daily_limit" | "free_duration_limit";

/**
 * Structured free-gate rejection. `message` is human-facing; `details` is
 * spread into the JSON error body so the tools UI can render the upgrade
 * prompt and link to the pricing anchor.
 */
export type FreeQuotaRejection = {
  ok: false;
  reason: FreeQuotaReason;
  status: number;
  message: string;
  details: Record<string, string | number | boolean>;
};

function freeRejection(
  reason: FreeQuotaReason,
  status: number,
  stage: "quota" | "duration_gate",
  message: string,
  extra: Record<string, string | number | boolean>,
): FreeQuotaRejection {
  return {
    ok: false,
    reason,
    status,
    message,
    details: {
      stage,
      reason,
      upgradeUrl: PRICING_ANCHOR,
      upgradeEligible: true,
      creditPackEligible: true,
      ...extra,
    },
  };
}

/** The (N+1)th free transcription of the UTC day for one anonymous visitor. */
export function freeDailyLimitOutcome(dailyLimit: number): FreeQuotaRejection {
  return freeRejection(
    "free_daily_limit",
    429,
    "quota",
    `You've used all ${dailyLimit} free transcripts for today. Continue with ${FREE_UPGRADE_OFFER}.`,
    { dailyLimit },
  );
}

/** A free-tier request for a video longer than FREE_MAX_DURATION_SEC. */
export function freeDurationOutcome(freeMaxSec: number): FreeQuotaRejection {
  const minutes = Math.max(1, Math.round(freeMaxSec / 60));
  return freeRejection(
    "free_duration_limit",
    400,
    "duration_gate",
    `Free transcripts cover videos up to ${minutes} minutes. Longer videos need ${FREE_UPGRADE_OFFER}.`,
    { maxDurationSec: freeMaxSec },
  );
}
