import type { AppEnv } from "./env";

// Per-user monthly Pro quota (300/month). Reserve-then-refund so failed jobs
// don't burn quota. Keyed by user id (replaces the earlier license-key model).

export const PRO_MONTHLY_LIMIT = 300;

function month(): string {
  return new Date().toISOString().slice(0, 7); // YYYY-MM (UTC)
}

export async function reserveProMonthly(env: AppEnv, userId: string): Promise<boolean> {
  const m = month();
  const row = await env.DB.prepare(
    `INSERT INTO user_usage (user_id, month, count) VALUES (?1, ?2, 1)
     ON CONFLICT(user_id, month) DO UPDATE SET count = count + 1
     RETURNING count`,
  )
    .bind(userId, m)
    .first<{ count: number }>();
  if ((row?.count ?? 1) > PRO_MONTHLY_LIMIT) {
    await env.DB.prepare(
      `UPDATE user_usage SET count = MAX(count - 1, 0) WHERE user_id = ?1 AND month = ?2`,
    )
      .bind(userId, m)
      .run();
    return false;
  }
  return true;
}

export async function refundProMonthly(env: AppEnv, userId: string): Promise<void> {
  const m = month();
  await env.DB.prepare(
    `UPDATE user_usage SET count = MAX(count - 1, 0) WHERE user_id = ?1 AND month = ?2`,
  )
    .bind(userId, m)
    .run();
}

export async function monthlyUsed(env: AppEnv, userId: string): Promise<number> {
  const row = await env.DB.prepare(
    `SELECT count FROM user_usage WHERE user_id = ?1 AND month = ?2`,
  )
    .bind(userId, month())
    .first<{ count: number }>();
  return row?.count ?? 0;
}
