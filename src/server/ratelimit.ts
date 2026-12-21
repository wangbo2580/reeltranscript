import type { AppEnv } from "./env";
import { intVar } from "./env";
import { hmacSha256Hex } from "./http";

// Anonymous free-tier limiting with two windows:
//   - daily:  FREE_DAILY_LIMIT (default 3) successful transcripts / IP / UTC day
//   - hourly: ABUSE_HOURLY_LIMIT (default 20) attempts / IP / hour (anti-hammer)
// We store only HMAC-SHA256(ip + window) — never the raw IP.

export type RateDecision =
  | { ok: true; dailyUsed: number; dailyLimit: number }
  | { ok: false; status: 429; reason: "daily" | "abuse"; dailyLimit: number };

function dayKey(now: Date): string {
  return `day:${now.toISOString().slice(0, 10)}`;
}
function hourKey(now: Date): string {
  return `hour:${now.toISOString().slice(0, 13)}`;
}
async function bump(env: AppEnv, ip: string, windowKey: string): Promise<number> {
  const ipHash = await hmacSha256Hex(env.RATE_LIMIT_SECRET, `${ip}:${windowKey}`);
  const db = env.DB;
  const row = await db
    .prepare(
      `INSERT INTO rate_limit (ip_hash, window_key, count) VALUES (?1, ?2, 1)
       ON CONFLICT(ip_hash, window_key)
       DO UPDATE SET count = count + 1, updated_at = CURRENT_TIMESTAMP
       RETURNING count`,
    )
    .bind(ipHash, windowKey)
    .first<{ count: number }>();
  return row?.count ?? 1;
}

async function unbump(env: AppEnv, ip: string, windowKey: string): Promise<void> {
  const ipHash = await hmacSha256Hex(env.RATE_LIMIT_SECRET, `${ip}:${windowKey}`);
  const db = env.DB;
  await db
    .prepare(
      `UPDATE rate_limit SET count = MAX(count - 1, 0), updated_at = CURRENT_TIMESTAMP
       WHERE ip_hash = ?1 AND window_key = ?2`,
    )
    .bind(ipHash, windowKey)
    .run();
}

/**
 * Reserve one free-tier slot for this IP. Increments both windows up front
 * (so parallel requests can't race past the limit), and returns a decision.
 * Call refundDaily() if the transcription ultimately fails — failed jobs
 * should not burn the user's 3/day.
 */
export async function reserveFreeSlot(env: AppEnv, ip: string, now = new Date()): Promise<RateDecision> {
  const dailyLimit = intVar(env.FREE_DAILY_LIMIT, 3);
  const abuseLimit = intVar(env.ABUSE_HOURLY_LIMIT, 20);

  const hourCount = await bump(env, ip, hourKey(now));
  if (hourCount > abuseLimit) {
    return { ok: false, status: 429, reason: "abuse", dailyLimit };
  }

  const dailyCount = await bump(env, ip, dayKey(now));
  if (dailyCount > dailyLimit) {
    await unbump(env, ip, dayKey(now)); // give the reservation back
    return { ok: false, status: 429, reason: "daily", dailyLimit };
  }

  return { ok: true, dailyUsed: dailyCount, dailyLimit };
}

export async function refundDaily(env: AppEnv, ip: string, reservedAt = new Date()): Promise<void> {
  await unbump(env, ip, dayKey(reservedAt));
}

/** Read-only: how many free transcripts the IP has used today (for /api/usage). */
export async function dailyUsed(env: AppEnv, ip: string): Promise<number> {
  const wk = dayKey(new Date());
  const ipHash = await hmacSha256Hex(env.RATE_LIMIT_SECRET, `${ip}:${wk}`);
  const row = await env.DB.prepare(
    `SELECT count FROM rate_limit WHERE ip_hash = ?1 AND window_key = ?2`,
  )
    .bind(ipHash, wk)
    .first<{ count: number }>();
  return row?.count ?? 0;
}

/** Count every upload attempt; failed uploads are still useful abuse signals. */
export async function reserveUploadAttempt(env: AppEnv, ip: string): Promise<boolean> {
  const limit = intVar(env.UPLOAD_HOURLY_LIMIT, 12);
  const count = await bump(env, ip, `upload:${hourKey(new Date())}`);
  return count <= limit;
}

export async function reserveTranslationSlot(
  env: AppEnv,
  ip: string,
  pro: boolean,
  now = new Date(),
): Promise<RateDecision> {
  const dailyLimit = intVar(env.FREE_TRANSLATION_DAILY_LIMIT, 1);
  const hourlyLimit = pro ? 30 : intVar(env.TRANSLATION_HOURLY_LIMIT, 6);
  const hourlyWindow = `translation:${hourKey(now)}`;
  const hourCount = await bump(env, ip, hourlyWindow);
  if (hourCount > hourlyLimit) {
    return { ok: false, status: 429, reason: "abuse", dailyLimit };
  }
  if (pro) return { ok: true, dailyUsed: 0, dailyLimit };

  const dailyWindow = `translation:${dayKey(now)}`;
  const dailyCount = await bump(env, ip, dailyWindow);
  if (dailyCount > dailyLimit) {
    await unbump(env, ip, dailyWindow);
    return { ok: false, status: 429, reason: "daily", dailyLimit };
  }
  return { ok: true, dailyUsed: dailyCount, dailyLimit };
}

export async function refundTranslationDaily(env: AppEnv, ip: string, reservedAt = new Date()): Promise<void> {
  await unbump(env, ip, `translation:${dayKey(reservedAt)}`);
}

// Explicit duration lookups count only toward the anti-abuse budget.
export async function allowDurationLookup(env: AppEnv, ip: string): Promise<boolean> {
  return await bump(env, ip, "duration:" + hourKey(new Date())) <= intVar(env.ABUSE_HOURLY_LIMIT, 20);
}
