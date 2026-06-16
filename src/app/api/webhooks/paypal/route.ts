import { getEnv, type AppEnv } from "@/server/env";
import { json } from "@/server/http";
import { verifyWebhook } from "@/server/paypal";

export const dynamic = "force-dynamic";

function planFromId(env: AppEnv, planId?: string): "monthly" | "annual" | null {
  if (planId && planId === env.PAYPAL_PLAN_MONTHLY) return "monthly";
  if (planId && planId === env.PAYPAL_PLAN_ANNUAL) return "annual";
  return null;
}

async function upgradeUser(
  env: AppEnv,
  opts: {
    userId: string;
    plan: "monthly" | "annual" | "lifetime";
    expiresAt: string | null;
    subscriptionId?: string;
    orderId?: string;
  },
): Promise<void> {
  // Set entitlement on the user
  await env.DB.prepare(
    `UPDATE users SET plan = 'pro', plan_kind = ?2, plan_expires_at = ?3 WHERE id = ?1`,
  )
    .bind(opts.userId, opts.plan, opts.expiresAt)
    .run();
  // Audit row (idempotent on PayPal ids)
  await env.DB.prepare(
    `INSERT OR IGNORE INTO orders
       (id, user_id, plan, status, paypal_subscription_id, paypal_order_id, expires_at)
     VALUES (?1, ?2, ?3, 'active', ?4, ?5, ?6)`,
  )
    .bind(
      crypto.randomUUID(),
      opts.userId,
      opts.plan,
      opts.subscriptionId ?? null,
      opts.orderId ?? null,
      opts.expiresAt,
    )
    .run();
}

export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const rawBody = await req.text(); // raw body required for signature verification

  // 1. Verify the event really came from PayPal
  const valid = await verifyWebhook(env, req.headers, rawBody).catch(() => false);
  if (!valid) return json({ error: "invalid signature" }, 400);

  const event = JSON.parse(rawBody) as {
    id?: string;
    event_type?: string;
    resource?: Record<string, unknown>;
  };

  // 2. Idempotency — skip events we've already processed
  if (event.id) {
    const res = await env.DB.prepare(
      `INSERT OR IGNORE INTO webhook_events (event_id) VALUES (?1)`,
    )
      .bind(event.id)
      .run();
    if (res.meta.changes === 0) return json({ ok: true, duplicate: true });
  }

  const r = (event.resource ?? {}) as Record<string, unknown>;
  const customId = r.custom_id as string | undefined; // our user id

  switch (event.event_type) {
    case "BILLING.SUBSCRIPTION.ACTIVATED": {
      const subscriptionId = r.id as string | undefined;
      const plan = planFromId(env, r.plan_id as string | undefined);
      const billing = r.billing_info as { next_billing_time?: string } | undefined;
      if (customId && subscriptionId && plan) {
        await upgradeUser(env, {
          userId: customId,
          plan,
          subscriptionId,
          expiresAt: billing?.next_billing_time ?? null,
        });
      }
      break;
    }

    case "PAYMENT.SALE.COMPLETED": {
      // Subscription renewal — extend by the user's actual plan period
      // (annual must add a year, not a month).
      const subscriptionId = r.billing_agreement_id as string | undefined;
      if (subscriptionId) {
        await env.DB.prepare(
          `UPDATE users
              SET plan = 'pro',
                  plan_expires_at = datetime(
                    'now',
                    CASE WHEN plan_kind = 'annual' THEN '+1 year' ELSE '+1 month' END
                  )
            WHERE id = (SELECT user_id FROM orders WHERE paypal_subscription_id = ?1)`,
        )
          .bind(subscriptionId)
          .run();
      }
      break;
    }

    case "BILLING.SUBSCRIPTION.CANCELLED":
    case "BILLING.SUBSCRIPTION.EXPIRED": {
      const subscriptionId = r.id as string | undefined;
      if (subscriptionId) {
        await env.DB.prepare(
          `UPDATE orders SET status = 'cancelled' WHERE paypal_subscription_id = ?1`,
        )
          .bind(subscriptionId)
          .run();
        await env.DB.prepare(
          `UPDATE users SET plan = 'free', plan_kind = NULL, plan_expires_at = NULL
             WHERE id = (SELECT user_id FROM orders WHERE paypal_subscription_id = ?1)`,
        )
          .bind(subscriptionId)
          .run();
      }
      break;
    }

    case "PAYMENT.CAPTURE.COMPLETED": {
      // One-time Lifetime purchase. custom_id is copied onto the capture resource.
      const orderId = (
        r.supplementary_data as { related_ids?: { order_id?: string } } | undefined
      )?.related_ids?.order_id;
      if (customId) {
        await upgradeUser(env, {
          userId: customId,
          plan: "lifetime",
          orderId: orderId ?? (r.id as string | undefined),
          expiresAt: null,
        });
      }
      break;
    }
  }

  return json({ ok: true });
}
