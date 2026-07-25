import type { AppEnv } from "./env";

// Per-user monthly Pro quota. Jobs and transcription seconds are both reserved
// and refunded so failed requests do not burn either allowance.

export const PRO_MONTHLY_LIMIT = 300;
export const PRO_MONTHLY_MINUTE_LIMIT = 900;
export const PRO_MONTHLY_SECOND_LIMIT = PRO_MONTHLY_MINUTE_LIMIT * 60;

function month(): string {
  return new Date().toISOString().slice(0, 7); // YYYY-MM (UTC)
}

export type ProReservation = {
  month: string;
};

export type ProMonthlyUsage = {
  count: number;
  durationSeconds: number;
};

export function billableDurationSeconds(durationSeconds: number): number {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) return 0;
  return Math.ceil(durationSeconds);
}

export async function reserveProMonthly(
  env: AppEnv,
  userId: string,
): Promise<ProReservation | null> {
  const m = month();
  const row = await env.DB.prepare(
    `INSERT INTO user_usage (user_id, month, count, duration_seconds)
     VALUES (?1, ?2, 1, 0)
     ON CONFLICT(user_id, month) DO UPDATE SET count = count + 1
       WHERE count < ?3
     RETURNING count`,
  )
    .bind(userId, m, PRO_MONTHLY_LIMIT)
    .first<{ count: number }>();
  return row ? { month: m } : null;
}

export async function reserveProDuration(
  env: AppEnv,
  userId: string,
  reservation: ProReservation,
  durationSeconds: number,
): Promise<number | null> {
  const seconds = billableDurationSeconds(durationSeconds);
  if (seconds === 0) return 0;
  const row = await env.DB.prepare(
    `UPDATE user_usage
        SET duration_seconds = duration_seconds + ?3
      WHERE user_id = ?1
        AND month = ?2
        AND duration_seconds + ?3 <= ?4
      RETURNING duration_seconds`,
  )
    .bind(userId, reservation.month, seconds, PRO_MONTHLY_SECOND_LIMIT)
    .first<{ duration_seconds: number }>();
  return row ? seconds : null;
}

export async function releaseProDuration(
  env: AppEnv,
  userId: string,
  reservation: ProReservation,
  durationSeconds: number,
): Promise<void> {
  const seconds = billableDurationSeconds(durationSeconds);
  if (seconds === 0) return;
  await env.DB.prepare(
    `UPDATE user_usage
        SET duration_seconds = MAX(duration_seconds - ?3, 0)
      WHERE user_id = ?1 AND month = ?2`,
  )
    .bind(userId, reservation.month, seconds)
    .run();
}

export async function refundProMonthly(
  env: AppEnv,
  userId: string,
  reservation: ProReservation,
  reservedDurationSeconds = 0,
): Promise<void> {
  const seconds = billableDurationSeconds(reservedDurationSeconds);
  await env.DB.prepare(
    `UPDATE user_usage
        SET count = MAX(count - 1, 0),
            duration_seconds = MAX(duration_seconds - ?3, 0)
      WHERE user_id = ?1 AND month = ?2`,
  )
    .bind(userId, reservation.month, seconds)
    .run();
}

export async function monthlyUsed(
  env: AppEnv,
  userId: string,
): Promise<ProMonthlyUsage> {
  const row = await env.DB.prepare(
    `SELECT count, duration_seconds
       FROM user_usage WHERE user_id = ?1 AND month = ?2`,
  )
    .bind(userId, month())
    .first<{ count: number; duration_seconds: number }>();
  return {
    count: row?.count ?? 0,
    durationSeconds: row?.duration_seconds ?? 0,
  };
}
