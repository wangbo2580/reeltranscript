import { getEnv, type AppEnv } from "@/server/env";
import { json } from "@/server/http";
import { verifyWebhook } from "@/server/paypal";
import { generateLicenseKey } from "@/server/license";

export const dynamic = "force-dynamic";

function planFromId(env: AppEnv, planId?: string): "monthly" | "annual" | null {
  if (planId && planId === env.PAYPAL_PLAN_MONTHLY) return "monthly";
  if (planId && planId === env.PAYPAL_PLAN_ANNUAL) return "annual";
  return null;
}

/** INSERT OR IGNORE so webhook retries can't create duplicate orders. */
async function issueLicense(
  env: AppEnv,
  opts: {
    plan: "monthly" | "annual" | "lifetime";
    email: string | null;
    subscriptionId?: string;
    orderId?: string;
    expiresAt: string | null;
  },
): Promise<void> {
  await env.DB.prepare(
    `INSERT OR IGNORE INTO orders
       (id, license_key, email, plan, status, paypal_subscription_id, paypal_order_id, expires_at)
     VALUES (?1, ?2, ?3, ?4, 'active', ?5, ?6, ?7)`,
  )
    .bind(
      crypto.randomUUID(),
      generateLicenseKey(),
      opts.email,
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

  switch (event.event_type) {
    case "BILLING.SUBSCRIPTION.ACTIVATED": {
      const subscriptionId = r.id as string | undefined;
      const plan = planFromId(env, r.plan_id as string | undefined);
      const subscriber = r.subscriber as { email_address?: string } | undefined;
      const billing = r.billing_info as { next_billing_time?: string } | undefined;
      if (subscriptionId && plan) {
        await issueLicense(env, {
          plan,
          email: subscriber?.email_address ?? null,
          subscriptionId,
          expiresAt: billing?.next_billing_time ?? null,
        });
      }
      break;
    }

    case "PAYMENT.SALE.COMPLETED": {
      // Subscription renewal — extend the active period.
      const subscriptionId = r.billing_agreement_id as string | undefined;
      if (subscriptionId) {
        await env.DB.prepare(
          `UPDATE orders SET status = 'active', expires_at = datetime('now','+1 month')
             WHERE paypal_subscription_id = ?1`,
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
      }
      break;
    }

    case "PAYMENT.CAPTURE.COMPLETED": {
      // One-time Lifetime purchase.
      const orderId = (r.supplementary_data as { related_ids?: { order_id?: string } } | undefined)
        ?.related_ids?.order_id;
      const payer = r.payer as { email_address?: string } | undefined;
      if (orderId) {
        await issueLicense(env, {
          plan: "lifetime",
          email: payer?.email_address ?? null,
          orderId,
          expiresAt: null,
        });
      }
      break;
    }
  }

  return json({ ok: true });
}
