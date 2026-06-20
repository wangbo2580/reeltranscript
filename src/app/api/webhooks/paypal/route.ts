import { getEnv, type AppEnv } from "@/server/env";
import { json } from "@/server/http";
import { verifyWebhook } from "@/server/paypal";
import { grantEntitlement } from "@/server/billing";

export const dynamic = "force-dynamic";

function planFromId(env: AppEnv, planId?: string): "monthly" | "annual" | null {
  if (planId && planId === env.PAYPAL_PLAN_MONTHLY) return "monthly";
  if (planId && planId === env.PAYPAL_PLAN_ANNUAL) return "annual";
  return null;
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
        const fallbackExpiry = new Date();
        if (plan === "annual") fallbackExpiry.setUTCFullYear(fallbackExpiry.getUTCFullYear() + 1);
        else fallbackExpiry.setUTCMonth(fallbackExpiry.getUTCMonth() + 1);
        await grantEntitlement(env, {
          userId: customId,
          plan,
          subscriptionId,
          expiresAt: billing?.next_billing_time ?? fallbackExpiry.toISOString(),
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
        await env.DB.prepare(
          `UPDATE orders
              SET status = 'active',
                  expires_at = (
                    SELECT plan_expires_at
                      FROM users
                     WHERE id = orders.user_id
                  )
            WHERE paypal_subscription_id = ?1`,
        )
          .bind(subscriptionId)
          .run();
      }
      break;
    }

    case "BILLING.SUBSCRIPTION.CANCELLED": {
      const subscriptionId = r.id as string | undefined;
      if (subscriptionId) {
        await env.DB.prepare(
          `UPDATE orders SET status = 'cancelled' WHERE paypal_subscription_id = ?1`,
        )
          .bind(subscriptionId)
          .run();
        // Keep access until plan_expires_at. isPro() will naturally downgrade
        // after the paid billing period ends.
      }
      break;
    }

    case "BILLING.SUBSCRIPTION.EXPIRED": {
      const subscriptionId = r.id as string | undefined;
      if (subscriptionId) {
        await env.DB.prepare(
          `UPDATE orders SET status = 'expired' WHERE paypal_subscription_id = ?1`,
        )
          .bind(subscriptionId)
          .run();
        await env.DB.prepare(
          `UPDATE users
              SET plan = 'free', plan_kind = NULL, plan_expires_at = NULL
            WHERE id = (
              SELECT user_id FROM orders WHERE paypal_subscription_id = ?1
            )`,
        )
          .bind(subscriptionId)
          .run();
      }
      break;
    }

  }

  return json({ ok: true });
}
