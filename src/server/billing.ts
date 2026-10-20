import type { AppEnv } from "./env";
import { fallbackPeriodEnd, type CreemCheckout } from "./creem";
import type { FunnelAttribution } from "@/lib/funnel-attribution";
import {
  CREDIT_PACK_PLAN,
  grantCreditPack,
  type CreditPackPlan,
} from "@/server/credits";

export type PaidPlan = "monthly" | "annual";
export type CheckoutPlan = PaidPlan | CreditPackPlan;
export type BillingStatus =
  | "pending"
  | "active"
  | "trialing"
  | "scheduled_cancel"
  | "past_due"
  | "canceled"
  | "expired"
  | "paused"
  | "refunded"
  | "disputed";

export const CHECKOUT_ABANDONMENT_REASONS = [
  "tax_or_total",
  "payment_method",
  "payment_verification",
  "checkout_trust",
  "price_or_value",
  "not_ready",
  "technical_error",
  "other",
] as const;

export type CheckoutAbandonmentReason = (typeof CHECKOUT_ABANDONMENT_REASONS)[number];

export type PendingCheckout = {
  requestId: string;
  checkoutId: string | null;
  checkoutUrl: string | null;
  plan: CheckoutPlan;
  productId: string;
  createdAt: string;
  engagementStatus: "open" | "abandoned";
  attribution: FunnelAttribution;
};

export type CheckoutRecoveryPrompt = {
  requestId: string;
  plan: CheckoutPlan;
  abandonedAt: string;
};

export type BillingSummary = {
  plan: PaidPlan | null;
  status: BillingStatus | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  customerId: string | null;
};

export type CheckoutOrderFinancials = {
  amount: number | null;
  currency: string | null;
};

type SubscriptionInput = {
  subscriptionId: string;
  userId: string;
  plan: PaidPlan;
  productId: string;
  customerId: string | null;
  status: BillingStatus;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd?: boolean;
  canceledAt?: string | null;
  eventAt?: string | null;
};

export async function hasActivePurchase(env: AppEnv, userId: string): Promise<boolean> {
  const row = await env.DB.prepare(
    `SELECT 1 FROM orders
      WHERE user_id = ?1
        AND provider = 'creem'
        AND plan IN ('monthly', 'annual')
        AND status = 'completed'
        AND created_at > datetime('now', '-2 hours')
     UNION ALL
     SELECT 1 FROM subscriptions
      WHERE user_id = ?1
        AND provider = 'creem'
        AND status IN ('active','trialing','scheduled_cancel','past_due')
     LIMIT 1`,
  )
    .bind(userId)
    .first();
  return Boolean(row);
}

export function parseCheckoutAbandonmentReason(
  value: unknown,
): CheckoutAbandonmentReason | null {
  return typeof value === "string" &&
    (CHECKOUT_ABANDONMENT_REASONS as readonly string[]).includes(value)
    ? (value as CheckoutAbandonmentReason)
    : null;
}

export async function markStaleCheckoutEngagement(
  env: AppEnv,
  userId: string,
): Promise<number> {
  const result = await env.DB.prepare(
    `UPDATE orders
        SET checkout_engagement_status = 'abandoned',
            abandoned_at = COALESCE(abandoned_at, CURRENT_TIMESTAMP),
            updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ?1
        AND provider = 'creem'
        AND mode = ?2
        AND status = 'pending'
        AND checkout_engagement_status = 'open'
        AND COALESCE(checkout_last_activity_at, created_at) <= datetime('now', '-24 hours')`,
  )
    .bind(userId, env.CREEM_MODE)
    .run();
  return result.meta.changes;
}

export async function findLatestPendingCheckout(
  env: AppEnv,
  userId: string,
  plan?: CheckoutPlan,
): Promise<PendingCheckout | null> {
  const row = await env.DB.prepare(
    `SELECT request_id, provider_checkout_id, provider_checkout_url, plan, product_id,
            created_at, checkout_engagement_status, traffic_class, source_class, landing_family
       FROM orders
      WHERE user_id = ?1 AND provider = 'creem' AND mode = ?2 AND status = 'pending'
        AND (?3 IS NULL OR plan = ?3)
      ORDER BY created_at DESC LIMIT 1`,
  )
    .bind(userId, env.CREEM_MODE, plan ?? null)
    .first<{
      request_id: string;
      provider_checkout_id: string | null;
      provider_checkout_url: string | null;
      plan: CheckoutPlan;
      product_id: string;
      created_at: string;
      checkout_engagement_status: "open" | "abandoned";
      traffic_class: FunnelAttribution["trafficClass"];
      source_class: FunnelAttribution["sourceClass"];
      landing_family: FunnelAttribution["landingFamily"];
    }>();
  return row
    ? {
        requestId: row.request_id,
        checkoutId: row.provider_checkout_id,
        checkoutUrl: row.provider_checkout_url,
        plan: row.plan,
        productId: row.product_id,
        createdAt: row.created_at,
        engagementStatus: row.checkout_engagement_status,
        attribution: {
          trafficClass: row.traffic_class,
          sourceClass: row.source_class,
          landingFamily: row.landing_family,
        },
      }
    : null;
}

export async function createPendingCheckout(
  env: AppEnv,
  input: {
    userId: string;
    plan: CheckoutPlan;
    productId: string;
    attribution: FunnelAttribution;
  },
): Promise<string | null> {
  const requestId = `rt_${crypto.randomUUID()}`;
  const result = await env.DB.prepare(
    `INSERT INTO orders
       (id, request_id, user_id, provider, mode, plan, product_id, status,
         checkout_engagement_status, checkout_last_activity_at, traffic_class, source_class,
         landing_family,
         created_at, updated_at)
     SELECT ?1, ?2, ?3, 'creem', ?4, ?5, ?6, 'pending',
             'open', CURRENT_TIMESTAMP, ?7, ?8, ?9, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      WHERE NOT EXISTS (
        SELECT 1 FROM orders
         WHERE user_id = ?3 AND provider = 'creem' AND mode = ?4
           AND plan = ?5 AND status = 'pending'
      )`,
  )
    .bind(
      crypto.randomUUID(),
      requestId,
      input.userId,
      env.CREEM_MODE,
      input.plan,
      input.productId,
      input.attribution.trafficClass,
      input.attribution.sourceClass,
      input.attribution.landingFamily,
    )
    .run();
  return result.meta.changes > 0 ? requestId : null;
}

export async function attachProviderCheckout(
  env: AppEnv,
  requestId: string,
  checkoutId: string,
  checkoutUrl: string,
): Promise<void> {
  await env.DB.prepare(
    `UPDATE orders
        SET provider_checkout_id = ?2,
            provider_checkout_url = ?3,
            checkout_last_activity_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
      WHERE request_id = ?1`,
  )
    .bind(requestId, checkoutId, checkoutUrl)
    .run();
}

export async function updateCheckoutUrl(
  env: AppEnv,
  requestId: string,
  checkoutUrl: string,
): Promise<void> {
  await env.DB.prepare(
    `UPDATE orders SET provider_checkout_url = ?2, updated_at = CURRENT_TIMESTAMP
      WHERE request_id = ?1 AND provider = 'creem'`,
  )
    .bind(requestId, checkoutUrl)
    .run();
}

export async function markCheckoutResumed(env: AppEnv, requestId: string): Promise<void> {
  await env.DB.prepare(
    `UPDATE orders
        SET checkout_engagement_status = 'open',
            checkout_last_activity_at = CURRENT_TIMESTAMP,
            checkout_resume_count = checkout_resume_count + 1,
            updated_at = CURRENT_TIMESTAMP
      WHERE request_id = ?1 AND provider = 'creem' AND status = 'pending'`,
  )
    .bind(requestId)
    .run();
}

export async function markProviderCheckoutExpired(
  env: AppEnv,
  requestId: string,
): Promise<void> {
  await env.DB.prepare(
    `UPDATE orders
        SET status = 'expired', checkout_engagement_status = 'expired',
            provider_checkout_url = NULL,
            updated_at = CURRENT_TIMESTAMP
      WHERE request_id = ?1 AND provider = 'creem' AND status = 'pending'`,
  )
    .bind(requestId)
    .run();
}

export async function failUnattachedCheckoutIfStale(
  env: AppEnv,
  requestId: string,
): Promise<boolean> {
  const result = await env.DB.prepare(
    `UPDATE orders
        SET status = 'failed', checkout_engagement_status = 'failed',
            provider_checkout_url = NULL,
            updated_at = CURRENT_TIMESTAMP
      WHERE request_id = ?1
        AND provider = 'creem'
        AND status = 'pending'
        AND provider_checkout_id IS NULL
        AND created_at <= datetime('now', '-2 minutes')`,
  )
    .bind(requestId)
    .run();
  return result.meta.changes > 0;
}

export async function getCheckoutRecoveryPrompt(
  env: AppEnv,
  userId: string,
  includeOpen = false,
  plan?: CheckoutPlan,
): Promise<CheckoutRecoveryPrompt | null> {
  const row = await env.DB.prepare(
    `SELECT request_id, plan, abandoned_at
       FROM orders
      WHERE user_id = ?1
        AND provider = 'creem'
        AND mode = ?2
        AND status = 'pending'
        AND checkout_engagement_status IN ('open', 'abandoned')
        AND (?3 = 1 OR checkout_engagement_status = 'abandoned')
        AND abandonment_feedback_at IS NULL
        AND (?4 IS NULL OR plan = ?4)
      ORDER BY COALESCE(abandoned_at, created_at) DESC LIMIT 1`,
  )
    .bind(userId, env.CREEM_MODE, includeOpen ? 1 : 0, plan ?? null)
    .first<{
      request_id: string;
      plan: CheckoutPlan;
      abandoned_at: string | null;
    }>();
  return row
    ? {
        requestId: row.request_id,
        plan: row.plan,
        abandonedAt: row.abandoned_at ?? new Date().toISOString(),
      }
    : null;
}

export async function recordCheckoutAbandonmentReason(
  env: AppEnv,
  input: { userId: string; requestId: string; reason: CheckoutAbandonmentReason; plan?: CheckoutPlan },
): Promise<boolean> {
  const result = await env.DB.prepare(
    `UPDATE orders
        SET abandonment_reason = ?3,
            abandonment_feedback_at = CURRENT_TIMESTAMP,
            checkout_engagement_status = 'abandoned',
            abandoned_at = COALESCE(abandoned_at, CURRENT_TIMESTAMP),
            updated_at = CURRENT_TIMESTAMP
      WHERE request_id = ?1
        AND user_id = ?2
        AND provider = 'creem'
        AND mode = ?4
        AND status = 'pending'
        AND checkout_engagement_status IN ('open', 'abandoned')
        AND abandonment_feedback_at IS NULL
        AND (?5 IS NULL OR plan = ?5)`,
  )
    .bind(input.requestId, input.userId, input.reason, env.CREEM_MODE, input.plan ?? null)
    .run();
  return result.meta.changes > 0;
}

export async function markCheckoutFailed(
  env: AppEnv,
  requestId: string,
): Promise<void> {
  await env.DB.prepare(
    `UPDATE orders
        SET status = 'failed', checkout_engagement_status = 'failed',
            provider_checkout_url = NULL,
            updated_at = CURRENT_TIMESTAMP
      WHERE request_id = ?1`,
  )
    .bind(requestId)
    .run();
}

export async function recordCheckoutCompleted(
  env: AppEnv,
  input: {
    requestId: string;
    checkoutId: string | null;
    orderId: string | null;
    transactionId?: string | null;
    subscriptionId: string | null;
    customerId: string | null;
    amount?: number | null;
    currency?: string | null;
  },
): Promise<boolean> {
  const amount =
    typeof input.amount === "number" &&
    Number.isSafeInteger(input.amount) &&
    input.amount >= 0
      ? input.amount
      : null;
  const currency =
    typeof input.currency === "string" && /^[a-z]{3}$/i.test(input.currency)
      ? input.currency.toUpperCase()
      : null;
  const result = await env.DB.prepare(
    `UPDATE orders
        SET provider_checkout_id = COALESCE(?2, provider_checkout_id),
            provider_order_id = COALESCE(?3, provider_order_id),
            provider_transaction_id = COALESCE(?4, provider_transaction_id),
            provider_subscription_id = COALESCE(?5, provider_subscription_id),
            provider_customer_id = COALESCE(?6, provider_customer_id),
            amount = COALESCE(?7, amount),
            currency = COALESCE(?8, currency),
            status = 'completed', checkout_engagement_status = 'converted',
            provider_checkout_url = NULL,
            checkout_last_activity_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE request_id = ?1`,
  )
    .bind(
      input.requestId,
      input.checkoutId,
      input.orderId,
      input.transactionId ?? null,
      input.subscriptionId,
      input.customerId,
      amount,
      currency,
    )
    .run();
  return result.meta.changes > 0;
}

export async function findBillingUserId(
  env: AppEnv,
  input: {
    metadataUserId?: string | null;
    subscriptionId?: string | null;
    customerId?: string | null;
    email?: string | null;
  },
): Promise<string | null> {
  if (input.metadataUserId) {
    const user = await env.DB.prepare(`SELECT id FROM users WHERE id = ?1`)
      .bind(input.metadataUserId)
      .first<{ id: string }>();
    if (user) return user.id;
  }
  if (input.subscriptionId) {
    const row = await env.DB.prepare(
      `SELECT user_id FROM subscriptions WHERE id = ?1
       UNION ALL
       SELECT user_id FROM orders WHERE provider_subscription_id = ?1
       LIMIT 1`,
    )
      .bind(input.subscriptionId)
      .first<{ user_id: string }>();
    if (row) return row.user_id;
  }
  if (input.customerId) {
    const row = await env.DB.prepare(
      `SELECT user_id FROM subscriptions WHERE customer_id = ?1
       UNION ALL
       SELECT user_id FROM orders WHERE provider_customer_id = ?1
       LIMIT 1`,
    )
      .bind(input.customerId)
      .first<{ user_id: string }>();
    if (row) return row.user_id;
  }
  if (input.email) {
    const row = await env.DB.prepare(`SELECT id FROM users WHERE lower(email) = lower(?1) LIMIT 1`)
      .bind(input.email)
      .first<{ id: string }>();
    if (row) return row.id;
  }
  return null;
}

export async function findPlanForSubscription(
  env: AppEnv,
  subscriptionId: string,
): Promise<PaidPlan | null> {
  const row = await env.DB.prepare(
    `SELECT plan FROM subscriptions WHERE id = ?1
     UNION ALL
     SELECT plan FROM orders WHERE provider_subscription_id = ?1
     LIMIT 1`,
  )
    .bind(subscriptionId)
    .first<{ plan: PaidPlan }>();
  return row?.plan ?? null;
}

export async function upsertSubscription(env: AppEnv, input: SubscriptionInput): Promise<boolean> {
  const result = await env.DB.prepare(
    `INSERT INTO subscriptions
       (id, user_id, provider, mode, plan, product_id, customer_id,
        status, current_period_end, scheduled_cancel, canceled_at, last_event_at)
     VALUES (?1, ?2, 'creem', ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)
     ON CONFLICT(id) DO UPDATE SET
       user_id = excluded.user_id,
       plan = excluded.plan,
       product_id = excluded.product_id,
       customer_id = COALESCE(excluded.customer_id, customer_id),
       status = excluded.status,
       current_period_end = COALESCE(excluded.current_period_end, current_period_end),
       scheduled_cancel = excluded.scheduled_cancel,
       canceled_at = COALESCE(excluded.canceled_at, canceled_at),
       last_event_at = COALESCE(excluded.last_event_at, last_event_at),
       updated_at = CURRENT_TIMESTAMP
     WHERE excluded.last_event_at IS NULL
        OR subscriptions.last_event_at IS NULL
        OR excluded.last_event_at >= subscriptions.last_event_at`,
  )
    .bind(
      input.subscriptionId,
      input.userId,
      env.CREEM_MODE,
      input.plan,
      input.productId,
      input.customerId,
      input.status,
      input.currentPeriodEnd,
      input.cancelAtPeriodEnd ? 1 : 0,
      input.canceledAt ?? null,
      input.eventAt ?? null,
    )
    .run();
  return result.meta.changes > 0;
}

export async function grantEntitlement(env: AppEnv, input: SubscriptionInput): Promise<void> {
  const status = input.status === "trialing" ? "trialing" : "active";
  const applied = await upsertSubscription(env, { ...input, status });
  if (!applied) return;
  if (!input.currentPeriodEnd) throw new Error("Paid subscription has no period end");
  await env.DB.prepare(
    `UPDATE users
        SET plan = 'pro', plan_kind = ?2, plan_expires_at = ?3
      WHERE id = ?1`,
  )
    .bind(input.userId, input.plan, input.currentPeriodEnd)
    .run();
}

export async function syncEntitlementPeriod(
  env: AppEnv,
  userId: string,
  plan: PaidPlan,
  currentPeriodEnd: string | null,
): Promise<void> {
  if (!currentPeriodEnd) return;
  await env.DB.prepare(
    `UPDATE users SET plan_kind = ?2, plan_expires_at = ?3
      WHERE id = ?1 AND plan = 'pro'`,
  )
    .bind(userId, plan, currentPeriodEnd)
    .run();
}

export async function revokeEntitlementForSubscription(
  env: AppEnv,
  subscriptionId: string,
): Promise<void> {
  const subscription = await env.DB.prepare(
    `SELECT user_id FROM subscriptions WHERE id = ?1`,
  )
    .bind(subscriptionId)
    .first<{ user_id: string }>();
  if (!subscription) return;

  const another = await env.DB.prepare(
    `SELECT 1 FROM subscriptions
      WHERE user_id = ?1 AND id <> ?2
        AND status IN ('active','trialing','scheduled_cancel','past_due')
        AND (current_period_end IS NULL OR datetime(current_period_end) > CURRENT_TIMESTAMP)
      LIMIT 1`,
  )
    .bind(subscription.user_id, subscriptionId)
    .first();
  if (another) return;

  await env.DB.prepare(
    `UPDATE users SET plan = 'free', plan_kind = NULL, plan_expires_at = NULL WHERE id = ?1`,
  )
    .bind(subscription.user_id)
    .run();
}

export async function getBillingSummary(env: AppEnv, userId: string): Promise<BillingSummary> {
  const subscription = await env.DB.prepare(
    `SELECT plan, status, current_period_end, scheduled_cancel, customer_id
       FROM subscriptions WHERE user_id = ?1 AND provider = 'creem'
      ORDER BY updated_at DESC LIMIT 1`,
  )
    .bind(userId)
    .first<{
      plan: PaidPlan;
      status: BillingStatus;
      current_period_end: string | null;
      scheduled_cancel: number;
      customer_id: string | null;
    }>();
  if (subscription) {
    return {
      plan: subscription.plan,
      status: subscription.status,
      currentPeriodEnd: subscription.current_period_end,
      cancelAtPeriodEnd: Boolean(subscription.scheduled_cancel),
      customerId: subscription.customer_id,
    };
  }

  const pending = await env.DB.prepare(
    `SELECT plan, provider_customer_id FROM orders
      WHERE user_id = ?1 AND provider = 'creem' AND status IN ('pending','completed')
        AND plan IN ('monthly', 'annual')
      ORDER BY updated_at DESC LIMIT 1`,
  )
    .bind(userId)
    .first<{ plan: PaidPlan; provider_customer_id: string | null }>();
  return {
    plan: pending?.plan ?? null,
    status: pending ? "pending" : null,
    currentPeriodEnd: null,
    cancelAtPeriodEnd: false,
    customerId: pending?.provider_customer_id ?? null,
  };
}

export async function beginWebhookEvent(
  env: AppEnv,
  eventId: string,
  eventType: string,
): Promise<boolean> {
  const result = await env.DB.prepare(
    `INSERT INTO webhook_events (event_id, event_type, status, attempts, received_at, updated_at)
     VALUES (?1, ?2, 'processing', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
     ON CONFLICT(event_id) DO UPDATE SET
       status = 'processing', attempts = attempts + 1, last_error = NULL,
       updated_at = CURRENT_TIMESTAMP
     WHERE webhook_events.status = 'failed'
        OR (webhook_events.status = 'processing'
            AND webhook_events.updated_at < datetime('now', '-5 minutes'))
     RETURNING event_id`,
  )
    .bind(eventId, eventType)
    .all<{ event_id: string }>();
  return result.results.length === 1;
}

export async function completeWebhookEvent(env: AppEnv, eventId: string): Promise<void> {
  await env.DB.prepare(
    `UPDATE webhook_events
        SET status = 'processed', processed_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
      WHERE event_id = ?1`,
  )
    .bind(eventId)
    .run();
}

export async function failWebhookEvent(
  env: AppEnv,
  eventId: string,
  error: unknown,
): Promise<void> {
  const message = error instanceof Error ? error.message : "Unknown webhook failure";
  await env.DB.prepare(
    `UPDATE webhook_events
        SET status = 'failed', last_error = ?2, updated_at = CURRENT_TIMESTAMP
      WHERE event_id = ?1`,
  )
    .bind(eventId, message.slice(0, 500))
    .run();
}

type UnknownRecord = Record<string, unknown>;

function record(value: unknown): UnknownRecord {
  return value && typeof value === "object" ? (value as UnknownRecord) : {};
}

function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function objectId(value: unknown): string | null {
  return stringValue(value) ?? stringValue(record(value).id);
}

export function checkoutOrderFinancials(value: unknown): CheckoutOrderFinancials {
  const order = record(value);
  const rawAmount = order.amount;
  const rawCurrency = order.currency;
  return {
    amount:
      typeof rawAmount === "number" &&
      Number.isSafeInteger(rawAmount) &&
      rawAmount >= 0
        ? rawAmount
        : null,
    currency:
      typeof rawCurrency === "string" && /^[a-z]{3}$/i.test(rawCurrency)
        ? rawCurrency.toUpperCase()
        : null,
  };
}

function checkoutProductId(checkout: CreemCheckout): string | null {
  const subscription = record(checkout.subscription);
  const order = record(checkout.order);
  const firstItem = Array.isArray(subscription.items) ? record(subscription.items[0]) : {};
  return (
    objectId(subscription.product) ??
    stringValue(firstItem.product_id) ??
    objectId(checkout.product) ??
    objectId(order.product)
  );
}

export type LocalCheckoutForReconcile = {
  request_id: string;
  plan: CheckoutPlan;
  product_id: string;
  mode: string;
};

export function checkoutMatchesLocalPending(
  checkout: CreemCheckout,
  currentUserId: string,
  local: PendingCheckout,
  mode: string,
): boolean {
  if (
    !local.checkoutId ||
    checkout.id !== local.checkoutId ||
    (checkout.status !== "pending" && checkout.status !== "processing") ||
    checkout.mode !== mode
  ) {
    return false;
  }
  const metadata = record(checkout.metadata);
  return (
    checkout.request_id === local.requestId &&
    stringValue(metadata.userId) === currentUserId &&
    stringValue(metadata.plan) === local.plan &&
    checkoutProductId(checkout) === local.productId
  );
}

export function checkoutMatchesLocalPurchase(
  checkout: CreemCheckout,
  currentUserId: string,
  local: LocalCheckoutForReconcile,
): boolean {
  if (!checkout.id || checkout.status !== "completed" || checkout.mode !== local.mode) return false;
  const metadata = record(checkout.metadata);
  const subscription = record(checkout.subscription);
  const subscriptionStatus = stringValue(subscription.status);
  return (
    stringValue(metadata.userId) === currentUserId &&
    stringValue(metadata.plan) === local.plan &&
    checkout.request_id === local.request_id &&
    (local.plan === CREDIT_PACK_PLAN || objectId(checkout.subscription) !== null) &&
    checkoutProductId(checkout) === local.product_id &&
    (!subscriptionStatus ||
      subscriptionStatus === "active" ||
      subscriptionStatus === "trialing")
  );
}

/**
 * Delayed-webhook safety net. The browser supplies only an opaque checkout id.
 * We grant only after it matches a checkout created server-side for this user,
 * then Creem confirms the same request, metadata, product, and subscription.
 */
export async function reconcileCheckout(
  env: AppEnv,
  checkout: CreemCheckout,
  currentUserId: string,
): Promise<boolean> {
  const checkoutId = stringValue(checkout.id);
  if (!checkoutId || checkout.status !== "completed") return false;

  const local = await env.DB.prepare(
    `SELECT request_id, plan, product_id, mode
       FROM orders
      WHERE provider_checkout_id = ?1 AND user_id = ?2
      LIMIT 1`,
  )
    .bind(checkoutId, currentUserId)
    .first<LocalCheckoutForReconcile>();
  if (!local) return false;

  if (!checkoutMatchesLocalPurchase(checkout, currentUserId, local)) return false;
  const subscription = record(checkout.subscription);
  const subscriptionId = objectId(checkout.subscription);
  const productId = checkoutProductId(checkout);
  if (!productId) return false;
  const orderId = objectId(checkout.order);
  if (local.plan === CREDIT_PACK_PLAN) {
    if (productId !== env.CREEM_PRODUCT_CREDITS || !orderId) return false;
    await recordCheckoutCompleted(env, {
      requestId: local.request_id,
      checkoutId,
      orderId,
      transactionId: objectId(record(checkout.order).transaction),
      subscriptionId: null,
      customerId:
        objectId(checkout.customer) ?? objectId(record(checkout.order).customer),
      ...checkoutOrderFinancials(checkout.order),
    });
    await grantCreditPack(env, {
      userId: currentUserId,
      requestId: local.request_id,
      productId,
      providerOrderId: orderId,
    });
    return true;
  }
  if (!subscriptionId) return false;
  const subscriptionStatus = stringValue(subscription.status);

  const customerId =
    objectId(checkout.customer) ??
    objectId(subscription.customer) ??
    objectId(record(checkout.order).customer);
  const currentPeriodEnd =
    stringValue(subscription.current_period_end_date) ?? fallbackPeriodEnd(local.plan);

  await recordCheckoutCompleted(env, {
    requestId: local.request_id,
    checkoutId,
    orderId: objectId(checkout.order),
    transactionId: objectId(record(checkout.order).transaction),
    subscriptionId,
    customerId,
    ...checkoutOrderFinancials(checkout.order),
  });
  await grantEntitlement(env, {
    subscriptionId,
    userId: currentUserId,
    plan: local.plan,
    productId: local.product_id,
    customerId,
    status: subscriptionStatus === "trialing" ? "trialing" : "active",
    currentPeriodEnd,
    eventAt: new Date().toISOString(),
  });
  return true;
}
