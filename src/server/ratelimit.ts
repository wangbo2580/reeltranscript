import type { AppEnv } from "./env";
import { intVar } from "./env";
import { sha256Hex } from "./http";

// Anonymous free-tier limiting with two windows:
//   - daily:  FREE_DAILY_LIMIT (default 3) successful transcripts / IP / UTC day
//   - hourly: ABUSE_HOURLY_LIMIT (default 20) attempts / IP / hour (anti-hammer)
// We store only SHA-256(ip + window) — never the raw IP.

export type RateDecision =
  | { ok: true; dailyUsed: number; dailyLimit: number }
  | { ok: false; status: 429; reason: "daily" | "abuse"; dailyLimit: number };

function dayKey(now: Date): string {
  return `day:${now.toISOString().slice(0, 10)}`;
}
function hourKey(now: Date): string {
  return `hour:${now.toISOString().slice(0, 13)}`;
}

async function bump(db: D1Database, ip: string, windowKey: string): Promise<number> {
  const ipHash = await sha256Hex(`${ip}:${windowKey}`);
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

async function unbump(db: D1Database, ip: string, windowKey: string): Promise<void> {
  const ipHash = await sha256Hex(`${ip}:${windowKey}`);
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
export async function reserveFreeSlot(env: AppEnv, ip: string): Promise<RateDecision> {
  const db = env.DB;
  const now = new Date();
  const dailyLimit = intVar(env.FREE_DAILY_LIMIT, 3);
  const abuseLimit = intVar(env.ABUSE_HOURLY_LIMIT, 20);

  // Lazy 90-day cleanup (PP retention promise) — only occasionally, it's a range scan.
  if (Math.random() < 0.05) {
    await db
      .prepare(`DELETE FROM rate_limit WHERE updated_at < datetime('now','-90 days')`)
      .run();
  }

  const hourCount = await bump(db, ip, hourKey(now));
  if (hourCount > abuseLimit) {
    return { ok: false, status: 429, reason: "abuse", dailyLimit };
  }

  const dailyCount = await bump(db, ip, dayKey(now));
  if (dailyCount > dailyLimit) {
    await unbump(db, ip, dayKey(now)); // give the reservation back
    return { ok: false, status: 429, reason: "daily", dailyLimit };
  }

  return { ok: true, dailyUsed: dailyCount, dailyLimit };
}

export async function refundDaily(env: AppEnv, ip: string): Promise<void> {
  await unbump(env.DB, ip, dayKey(new Date()));
}

/** Read-only: how many free transcripts the IP has used today (for /api/usage). */
export async function dailyUsed(env: AppEnv, ip: string): Promise<number> {
  const wk = dayKey(new Date());
  const ipHash = await sha256Hex(`${ip}:${wk}`);
  const row = await env.DB.prepare(
    `SELECT count FROM rate_limit WHERE ip_hash = ?1 AND window_key = ?2`,
  )
    .bind(ipHash, wk)
    .first<{ count: number }>();
  return row?.count ?? 0;
}
