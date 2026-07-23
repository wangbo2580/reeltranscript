import type { AppEnv } from "./env";

export type PaidPlan = "monthly" | "annual";

// Creem billing. Every handler is IDEMPOTENT (upsert by subscription id + an
// event-ordering guard), so a duplicate or out-of-order webhook delivery is
// safe and we never need exactly-once processing. checkout.completed is the
// guaranteed grant path (it always carries our metadata.userId); subscription.*
// events sync/renew and are best-effort (they resolve the user via the row
// checkout.completed already wrote).

const UUID_RE = /^[0-9a-f-]{36}$/i;

export function planFromProduct(env: AppEnv, productId: string | undefined): PaidPlan | null {
  if (!productId) return null;
  if (productId === env.CREEM_PRODUCT_MONTHLY) return "monthly";
  if (productId === env.CREEM_PRODUCT_ANNUAL) return "annual";
  return null;
}

function fallbackPeriodEnd(plan: PaidPlan): string {
  const d = new Date();
  if (plan === "annual") d.setUTCFullYear(d.getUTCFullYear() + 1);
  else d.setUTCMonth(d.getUTCMonth() + 1);
  return d.toISOString();
}

/** A node may be a bare id string or an object with an `id`. */
function idOf(node: unknown): string | undefined {
  if (typeof node === "string") return node;
  if (node && typeof node === "object" && typeof (node as { id?: unknown }).id === "string") {
    return (node as { id: string }).id;
  }
  return undefined;
}

function asObject(node: unknown): Record<string, unknown> {
  return node && typeof node === "object" ? (node as Record<string, unknown>) : {};
}

function validUuid(value: unknown): string | undefined {
  return typeof value === "string" && UUID_RE.test(value) ? value : undefined;
}

// ── Pre-checkout ────────────────────────────────────────────────────────────

export async function hasActiveOrPendingPurchase(env: AppEnv, userId: string): Promise<boolean> {
  const sub = await env.DB.prepare(
    `SELECT 1 FROM subscriptions
      WHERE user_id = ?1 AND status IN ('active','trialing','scheduled_cancel','past_due')
      LIMIT 1`,
  )
    .bind(userId)
    .first();
  if (sub) return true;
  // A pending checkout only blocks for 15 min so an abandoned attempt doesn't
  // lock the user out for a day.
  const pending = await env.DB.prepare(
    `SELECT 1 FROM orders
      WHERE user_id = ?1 AND status = 'pending' AND created_at > datetime('now','-15 minutes')
      LIMIT 1`,
  )
    .bind(userId)
    .first();
  return Boolean(pending);
}

export async function recordCheckoutAttempt(
  env: AppEnv,
  opts: { userId: string; plan: PaidPlan; requestId: string; checkoutId: string },
): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO orders
       (id, user_id, plan, status, provider, mode, request_id, provider_checkout_id, created_at, updated_at)
     VALUES (?1, ?2, ?3, 'pending', 'creem', ?4, ?5, ?6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
  )
    .bind(crypto.randomUUID(), opts.userId, opts.plan, env.CREEM_MODE, opts.requestId, opts.checkoutId)
    .run();
}

// ── Entitlement writes (idempotent) ─────────────────────────────────────────

async function resolveUserId(
  env: AppEnv,
  hints: { metadataUserId?: string; subscriptionId?: string; customerId?: string },
): Promise<string | undefined> {
  if (hints.metadataUserId) return hints.metadataUserId;
  if (hints.subscriptionId) {
    const row = await env.DB.prepare(`SELECT user_id FROM subscriptions WHERE id = ?1`)
      .bind(hints.subscriptionId)
      .first<{ user_id: string }>();
    if (row?.user_id) return row.user_id;
    const ord = await env.DB.prepare(
      `SELECT user_id FROM orders WHERE provider_subscription_id = ?1 LIMIT 1`,
    )
      .bind(hints.subscriptionId)
      .first<{ user_id: string | null }>();
    if (ord?.user_id) return ord.user_id;
  }
  if (hints.customerId) {
    const row = await env.DB.prepare(`SELECT id FROM users WHERE creem_customer_id = ?1 LIMIT 1`)
      .bind(hints.customerId)
      .first<{ id: string }>();
    if (row?.id) return row.id;
  }
  return undefined;
}

// Statuses that keep Pro access (canceled keeps it until the period end; isPro()
// downgrades at expiry). Anything in REVOKE ends access now. Unknown statuses
// leave the user's entitlement untouched — conservative both ways: we neither
// over-grant nor accidentally cut off a paying user on a status we don't model.
const ACCESS_STATUSES = new Set(["active", "trialing", "scheduled_cancel", "past_due", "canceled"]);
const REVOKE_STATUSES = new Set(["paused", "expired", "unpaid", "refunded"]);

function entitlementFor(status: string): "grant" | "revoke" | "keep" {
  if (ACCESS_STATUSES.has(status)) return "grant";
  if (REVOKE_STATUSES.has(status)) return "revoke";
  return "keep";
}

/**
 * Record a subscription's state and apply the matching entitlement. The status
 * — not the event name — decides access, so a catch-all subscription.update that
 * carries e.g. status:"paused" revokes instead of wrongly granting Pro.
 */
async function syncSubscription(
  env: AppEnv,
  input: {
    subscriptionId: string;
    userId: string;
    plan: PaidPlan;
    status: string;
    periodEnd: string;
    customerId?: string;
    productId?: string;
    eventAtIso: string;
  },
): Promise<void> {
  const scheduledCancel = input.status === "scheduled_cancel";
  const entitlement = entitlementFor(input.status);
  // Ordering guard: don't let an older event overwrite a newer state.
  const existing = await env.DB.prepare(
    `SELECT last_event_at FROM subscriptions WHERE id = ?1`,
  )
    .bind(input.subscriptionId)
    .first<{ last_event_at: string | null }>();
  if (existing?.last_event_at && input.eventAtIso < existing.last_event_at) return;

  await env.DB.prepare(
    `INSERT INTO subscriptions
       (id, user_id, provider, mode, plan, status, current_period_end, scheduled_cancel,
        customer_id, product_id, last_event_at, created_at, updated_at)
     VALUES (?1, ?2, 'creem', ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
     ON CONFLICT(id) DO UPDATE SET
       user_id            = excluded.user_id,
       plan               = excluded.plan,
       status             = excluded.status,
       current_period_end = excluded.current_period_end,
       scheduled_cancel   = excluded.scheduled_cancel,
       customer_id        = COALESCE(excluded.customer_id, subscriptions.customer_id),
       product_id         = COALESCE(excluded.product_id, subscriptions.product_id),
       last_event_at      = excluded.last_event_at,
       updated_at         = CURRENT_TIMESTAMP`,
  )
    .bind(
      input.subscriptionId,
      input.userId,
      env.CREEM_MODE,
      input.plan,
      input.status,
      input.periodEnd,
      scheduledCancel ? 1 : 0,
      input.customerId ?? null,
      input.productId ?? null,
      input.eventAtIso,
    )
    .run();

  if (entitlement === "grant") {
    await env.DB.prepare(
      `UPDATE users
          SET plan = 'pro',
              plan_kind = ?2,
              plan_expires_at = ?3,
              creem_customer_id = COALESCE(?4, creem_customer_id)
        WHERE id = ?1`,
    )
      .bind(input.userId, input.plan, input.periodEnd, input.customerId ?? null)
      .run();

    // Attach the payment to the most recent pending order for audit.
    await env.DB.prepare(
      `UPDATE orders
          SET status = 'active',
              provider_subscription_id = ?2,
              provider_customer_id = COALESCE(?3, provider_customer_id),
              product_id = COALESCE(?4, product_id),
              updated_at = CURRENT_TIMESTAMP
        WHERE id = (
          SELECT id FROM orders
           WHERE user_id = ?1 AND status = 'pending'
           ORDER BY created_at DESC LIMIT 1
        )`,
    )
      .bind(input.userId, input.subscriptionId, input.customerId ?? null, input.productId ?? null)
      .run();
  } else if (entitlement === "revoke") {
    await env.DB.prepare(
      `UPDATE users SET plan = 'free', plan_kind = NULL, plan_expires_at = NULL WHERE id = ?1`,
    )
      .bind(input.userId)
      .run();
    await env.DB.prepare(
      `UPDATE orders SET status = ?2, updated_at = CURRENT_TIMESTAMP WHERE provider_subscription_id = ?1`,
    )
      .bind(input.subscriptionId, input.status)
      .run();
  }
  // entitlement === "keep": record the row, leave the user's plan untouched.
}

async function applySubscriptionNode(
  env: AppEnv,
  subNode: unknown,
  eventAtIso: string,
  hints: { userId?: string; plan?: PaidPlan },
): Promise<void> {
  const subscriptionId = idOf(subNode);
  if (!subscriptionId) return;
  const sub = asObject(subNode);
  const customerId = idOf(sub.customer);
  const productId = idOf(sub.product);
  const plan = hints.plan ?? planFromProduct(env, productId) ?? (await existingPlan(env, subscriptionId));
  const userId =
    hints.userId ??
    (await resolveUserId(env, {
      metadataUserId: validUuid(asObject(sub.metadata).userId),
      subscriptionId,
      customerId,
    }));
  if (!userId || !plan) return; // can't map yet — checkout.completed is the guaranteed path

  const periodEnd =
    typeof sub.current_period_end_date === "string" ? sub.current_period_end_date : fallbackPeriodEnd(plan);
  const status = typeof sub.status === "string" ? sub.status : "active";
  await syncSubscription(env, {
    subscriptionId,
    userId,
    plan,
    status,
    periodEnd,
    customerId,
    productId,
    eventAtIso,
  });
}

async function existingPlan(env: AppEnv, subscriptionId: string): Promise<PaidPlan | undefined> {
  const row = await env.DB.prepare(`SELECT plan FROM subscriptions WHERE id = ?1`)
    .bind(subscriptionId)
    .first<{ plan: string }>();
  return row?.plan === "monthly" || row?.plan === "annual" ? row.plan : undefined;
}

async function updateStatus(
  env: AppEnv,
  subscriptionId: string,
  status: string,
  opts: { scheduledCancel?: boolean; revoke: boolean; eventAtIso: string },
): Promise<void> {
  const existing = await env.DB.prepare(`SELECT last_event_at, user_id FROM subscriptions WHERE id = ?1`)
    .bind(subscriptionId)
    .first<{ last_event_at: string | null; user_id: string }>();
  if (existing?.last_event_at && opts.eventAtIso < existing.last_event_at) return;

  await env.DB.prepare(
    `UPDATE subscriptions
        SET status = ?2,
            scheduled_cancel = ?3,
            last_event_at = ?4,
            updated_at = CURRENT_TIMESTAMP
      WHERE id = ?1`,
  )
    .bind(subscriptionId, status, opts.scheduledCancel ? 1 : 0, opts.eventAtIso)
    .run();

  await env.DB.prepare(`UPDATE orders SET status = ?2, updated_at = CURRENT_TIMESTAMP WHERE provider_subscription_id = ?1`)
    .bind(subscriptionId, status)
    .run();

  if (opts.revoke && existing?.user_id) {
    await env.DB.prepare(
      `UPDATE users SET plan = 'free', plan_kind = NULL, plan_expires_at = NULL WHERE id = ?1`,
    )
      .bind(existing.user_id)
      .run();
  }
}

// ── Event dispatch ──────────────────────────────────────────────────────────

export type CreemWebhookEvent = {
  id?: string;
  eventType?: string;
  created_at?: number;
  object?: unknown;
};

export async function processEvent(env: AppEnv, event: CreemWebhookEvent): Promise<void> {
  const object = asObject(event.object);
  const eventAtIso =
    typeof event.created_at === "number"
      ? new Date(event.created_at).toISOString()
      : new Date().toISOString();

  switch (event.eventType) {
    case "checkout.completed": {
      const userId = validUuid(asObject(object.metadata).userId);
      const metaPlan = asObject(object.metadata).plan;
      const plan = metaPlan === "monthly" || metaPlan === "annual" ? (metaPlan as PaidPlan) : undefined;
      const customerId = idOf(object.customer);
      if (userId && customerId) {
        await env.DB.prepare(
          `UPDATE users SET creem_customer_id = COALESCE(?2, creem_customer_id) WHERE id = ?1`,
        )
          .bind(userId, customerId)
          .run();
      }
      // Link the order row by checkout id.
      const checkoutId = idOf(object) ?? undefined;
      if (checkoutId) {
        await env.DB.prepare(
          `UPDATE orders SET provider_customer_id = COALESCE(?2, provider_customer_id), updated_at = CURRENT_TIMESTAMP
            WHERE provider_checkout_id = ?1`,
        )
          .bind(checkoutId, customerId ?? null)
          .run();
      }
      // Guaranteed grant path: we know userId + plan from our own metadata.
      await applySubscriptionNode(env, object.subscription, eventAtIso, { userId, plan });
      break;
    }
    case "subscription.paid":
    case "subscription.active":
    case "subscription.trialing":
    case "subscription.update":
      await applySubscriptionNode(env, event.object, eventAtIso, {});
      break;
    case "subscription.scheduled_cancel": {
      const id = idOf(event.object);
      if (id) await updateStatus(env, id, "scheduled_cancel", { scheduledCancel: true, revoke: false, eventAtIso });
      break;
    }
    case "subscription.past_due": {
      const id = idOf(event.object);
      // Grace period — keep access while Creem retries payment.
      if (id) await updateStatus(env, id, "past_due", { revoke: false, eventAtIso });
      break;
    }
    case "subscription.canceled": {
      const id = idOf(event.object);
      // Keep access until current_period_end; isPro() downgrades at expiry.
      if (id) await updateStatus(env, id, "canceled", { revoke: false, eventAtIso });
      break;
    }
    case "subscription.paused": {
      const id = idOf(event.object);
      if (id) await updateStatus(env, id, "paused", { revoke: true, eventAtIso });
      break;
    }
    case "subscription.expired": {
      const id = idOf(event.object);
      if (id) await updateStatus(env, id, "expired", { revoke: true, eventAtIso });
      break;
    }
    case "refund.created": {
      // Revoke access for the refunded subscription/customer.
      const subscriptionId = idOf(object.subscription);
      if (subscriptionId) {
        await updateStatus(env, subscriptionId, "refunded", { revoke: true, eventAtIso });
      } else {
        const customerId = idOf(object.customer);
        const userId = await resolveUserId(env, { customerId });
        if (userId) {
          await env.DB.prepare(
            `UPDATE users SET plan = 'free', plan_kind = NULL, plan_expires_at = NULL WHERE id = ?1`,
          )
            .bind(userId)
            .run();
        }
      }
      break;
    }
    case "dispute.created":
      // Flag for manual handling; do not auto-revoke.
      console.warn("creem dispute.created", idOf(object.subscription) ?? idOf(object.customer));
      break;
    default:
      break; // unknown event — safely ignored (still marked processed)
  }
}

/**
 * Success-page reconciliation: only trust a checkout fetched server-side from
 * Creem, and only for the currently-signed-in user. Never grant from browser
 * query params.
 */
export async function reconcileCheckout(
  env: AppEnv,
  checkout: { status?: string; metadata?: Record<string, unknown> | null; subscription?: unknown; customer?: unknown; id?: string },
  currentUserId: string,
): Promise<boolean> {
  if (checkout.status !== "completed") return false;
  const metaUserId = validUuid(asObject(checkout.metadata).userId);
  if (metaUserId !== currentUserId) return false; // never grant for someone else
  const metaPlan = asObject(checkout.metadata).plan;
  const plan = metaPlan === "monthly" || metaPlan === "annual" ? (metaPlan as PaidPlan) : undefined;
  const customerId = idOf(checkout.customer);
  if (customerId) {
    await env.DB.prepare(`UPDATE users SET creem_customer_id = COALESCE(?2, creem_customer_id) WHERE id = ?1`)
      .bind(currentUserId, customerId)
      .run();
  }
  await applySubscriptionNode(env, checkout.subscription, new Date().toISOString(), {
    userId: currentUserId,
    plan,
  });
  return true;
}
