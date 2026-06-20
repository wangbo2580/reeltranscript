import type { AppEnv } from "./env";

export type PaidPlan = "monthly" | "annual";

type Entitlement = {
  userId: string;
  plan: PaidPlan;
  expiresAt: string | null;
  subscriptionId?: string;
};

export async function hasActiveOrPendingPurchase(
  env: AppEnv,
  userId: string,
): Promise<boolean> {
  const row = await env.DB.prepare(
    `SELECT 1
       FROM orders
      WHERE user_id = ?1
        AND (
          status = 'active'
          OR (status = 'pending' AND created_at > datetime('now', '-1 day'))
        )
      LIMIT 1`,
  )
    .bind(userId)
    .first();
  return Boolean(row);
}

export async function recordPendingPurchase(
  env: AppEnv,
  opts: {
    userId: string;
    plan: PaidPlan;
    subscriptionId?: string;
  },
): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO orders
       (id, user_id, plan, status, paypal_subscription_id)
     VALUES (?1, ?2, ?3, 'pending', ?4)`,
  )
    .bind(
      crypto.randomUUID(),
      opts.userId,
      opts.plan,
      opts.subscriptionId ?? null,
    )
    .run();
}

export async function grantEntitlement(env: AppEnv, opts: Entitlement): Promise<void> {
  await env.DB.prepare(
    `UPDATE users
        SET plan = 'pro', plan_kind = ?2, plan_expires_at = ?3
      WHERE id = ?1`,
  )
    .bind(opts.userId, opts.plan, opts.expiresAt)
    .run();

  if (!opts.subscriptionId) return;

  const updated = await env.DB.prepare(
    `UPDATE orders
        SET user_id = ?2, plan = ?3, status = 'active', expires_at = ?4
      WHERE paypal_subscription_id = ?1`,
  )
    .bind(opts.subscriptionId, opts.userId, opts.plan, opts.expiresAt)
    .run();
  if (updated.meta.changes === 0) {
    await env.DB.prepare(
      `INSERT INTO orders
         (id, user_id, plan, status, paypal_subscription_id, expires_at)
       VALUES (?1, ?2, ?3, 'active', ?4, ?5)`,
    )
      .bind(crypto.randomUUID(), opts.userId, opts.plan, opts.subscriptionId, opts.expiresAt)
      .run();
  }
}
