import { describe, expect, it } from "vitest";
import {
  DEFAULT_RAPIDAPI_MONTHLY_QUOTA,
  TIKTOK_FALLBACK_SHED_RATIO,
  billingPeriodStart,
  evaluateBudget,
  rapidApiBudget,
} from "./quota";
import type { AppEnv } from "./env";

const QUOTA = 6000;

describe("billingPeriodStart", () => {
  it("uses this month's reset day once it has passed", () => {
    expect(billingPeriodStart(new Date("2026-07-29T10:00:00Z"), 28)).toBe("2026-07-28");
  });

  it("falls back to last month's reset day before it arrives", () => {
    // The whole point: on Aug 3 with a 28th cycle, the period opened Jul 28 —
    // a calendar-month counter would have wrongly reset to zero on Aug 1.
    expect(billingPeriodStart(new Date("2026-08-03T10:00:00Z"), 28)).toBe("2026-07-28");
  });

  it("is exact on the reset day itself", () => {
    expect(billingPeriodStart(new Date("2026-08-28T00:00:00Z"), 28)).toBe("2026-08-28");
  });

  it("rolls back across a year boundary", () => {
    expect(billingPeriodStart(new Date("2026-01-05T10:00:00Z"), 15)).toBe("2025-12-15");
  });

  it("clamps out-of-range and non-finite cycle days to 1..28", () => {
    expect(billingPeriodStart(new Date("2026-07-29T10:00:00Z"), 31)).toBe("2026-07-28");
    expect(billingPeriodStart(new Date("2026-07-29T10:00:00Z"), 0)).toBe("2026-07-01");
    expect(billingPeriodStart(new Date("2026-07-29T10:00:00Z"), Number.NaN)).toBe("2026-07-01");
  });

  it("defaults to calendar months when the cycle day is 1", () => {
    expect(billingPeriodStart(new Date("2026-07-29T10:00:00Z"), 1)).toBe("2026-07-01");
  });
});

describe("evaluateBudget", () => {
  it("allows everything well under the quota", () => {
    const b = evaluateBudget(100, QUOTA);
    expect(b.allowTikTokFallback).toBe(true);
    expect(b.exhausted).toBe(false);
    expect(b.ratio).toBeCloseTo(100 / QUOTA);
  });

  it("sheds the TikTok fallback exactly at the shed ratio", () => {
    const atRatio = evaluateBudget(QUOTA * TIKTOK_FALLBACK_SHED_RATIO, QUOTA);
    expect(atRatio.allowTikTokFallback).toBe(false);
    // ...but Instagram/Facebook keep working — that is the whole point.
    expect(atRatio.exhausted).toBe(false);

    const justUnder = evaluateBudget(QUOTA * TIKTOK_FALLBACK_SHED_RATIO - 1, QUOTA);
    expect(justUnder.allowTikTokFallback).toBe(true);
  });

  it("marks exhausted only when the quota is fully consumed", () => {
    expect(evaluateBudget(QUOTA - 1, QUOTA).exhausted).toBe(false);
    expect(evaluateBudget(QUOTA, QUOTA).exhausted).toBe(true);
    expect(evaluateBudget(QUOTA + 500, QUOTA).exhausted).toBe(true);
  });

  it("treats a non-positive quota as 'shedding disabled'", () => {
    const b = evaluateBudget(999_999, 0);
    expect(b.allowTikTokFallback).toBe(true);
    expect(b.exhausted).toBe(false);
    expect(b.ratio).toBe(0);
  });

  it("clamps nonsense usage values to 0", () => {
    expect(evaluateBudget(Number.NaN, QUOTA).used).toBe(0);
    expect(evaluateBudget(-5, QUOTA).used).toBe(0);
  });
});

function envWith(
  first: () => Promise<{ used: number } | null>,
  captured?: { sql?: string; bound?: unknown },
): AppEnv {
  return {
    RAPIDAPI_MONTHLY_QUOTA: String(QUOTA),
    RAPIDAPI_CYCLE_DAY: "28",
    DB: {
      prepare: (sql: string) => {
        if (captured) captured.sql = sql;
        return {
          bind: (value: unknown) => {
            if (captured) captured.bound = value;
            return { first };
          },
        };
      },
    },
  } as unknown as AppEnv;
}

describe("rapidApiBudget", () => {
  it("reads month-to-date attempts from the metrics table", async () => {
    const b = await rapidApiBudget(envWith(async () => ({ used: 5200 })));
    expect(b.used).toBe(5200);
    expect(b.quota).toBe(QUOTA);
    expect(b.allowTikTokFallback).toBe(false); // 5200/6000 = 0.867 > 0.8
    expect(b.exhausted).toBe(false);
    expect(b.degraded).toBe(false);
  });

  it("fails OPEN when the metrics read throws", async () => {
    const b = await rapidApiBudget(
      envWith(async () => {
        throw new Error("D1 unavailable");
      }),
    );
    // A metrics outage must not take transcription down to protect a $2 plan.
    expect(b.allowTikTokFallback).toBe(true);
    expect(b.exhausted).toBe(false);
    expect(b.degraded).toBe(true);
  });

  it("handles an empty table (no resolves yet this month)", async () => {
    const b = await rapidApiBudget(envWith(async () => null));
    expect(b.used).toBe(0);
    expect(b.allowTikTokFallback).toBe(true);
  });

  it("queries from the billing-period start, not the calendar month", async () => {
    const captured: { sql?: string; bound?: unknown } = {};
    await rapidApiBudget(envWith(async () => ({ used: 10 }), captured), new Date("2026-08-03T00:00:00Z"));
    expect(captured.bound).toBe("2026-07-28");
    expect(captured.sql).toContain("day >= ?1");
  });

  it("falls back to the default quota when the var is missing", async () => {
    const env = { DB: { prepare: () => ({ bind: () => ({ first: async () => ({ used: 0 }) }) }) } };
    const b = await rapidApiBudget(env as unknown as AppEnv);
    expect(b.quota).toBe(DEFAULT_RAPIDAPI_MONTHLY_QUOTA);
  });
});
