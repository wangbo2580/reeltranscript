import {
  beginWebhookEvent,
  completeWebhookEvent,
  checkoutOrderFinancials,
  failWebhookEvent,
  findBillingUserId,
  findPlanForSubscription,
  grantEntitlement,
  recordCheckoutCompleted,
  revokeEntitlementForSubscription,
  syncEntitlementPeriod,
  upsertSubscription,
  type BillingStatus,
  type PaidPlan,
} from "@/server/billing";
import {
  fallbackPeriodEnd,
  isProductionDashboardTestEvent,
  planFromProduct,
  verifyCreemWebhook,
} from "@/server/creem";
import {
  CREDIT_PACK_PLAN,
  grantCreditPack,
  revokeCreditGrantByProviderOrder,
  revokeCreditGrantByProviderTransaction,
} from "@/server/credits";
import { getEnv, type AppEnv } from "@/server/env";
import { json } from "@/server/http";

export const dynamic = "force-dynamic";

type UnknownRecord = Record<string, unknown>;
type CreemEvent = { id?: string; eventType?: string; created_at?: number; object?: unknown };

function record(value: unknown): UnknownRecord {
  return value && typeof value === "object" ? (value as UnknownRecord) : {};
}
function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function objectId(value: unknown): string | null {
  return stringValue(value) ?? stringValue(record(value).id);
}

function metadataOf(value: UnknownRecord): UnknownRecord {
  return record(value.metadata);
}

function productIdOf(value: UnknownRecord): string | null {
  const direct = objectId(value.product);
  if (direct) return direct;
  const firstItem = Array.isArray(value.items) ? record(value.items[0]) : {};
  return stringValue(firstItem.product_id);
}

function customerOf(value: UnknownRecord): { id: string | null; email: string | null } {
  const customer = record(value.customer);
  return {
    id: objectId(value.customer),
    email: stringValue(customer.email),
  };
}

function isoEventTime(event: CreemEvent): string {
  return typeof event.created_at === "number"
    ? new Date(event.created_at).toISOString()
    : new Date().toISOString();
}

function statusOf(value: unknown, fallback: BillingStatus): BillingStatus {
  const allowed: BillingStatus[] = [
    "pending",
    "active",
    "trialing",
    "scheduled_cancel",
    "past_due",
    "canceled",
    "expired",
    "paused",
    "refunded",
    "disputed",
  ];
  return allowed.includes(value as BillingStatus) ? (value as BillingStatus) : fallback;
}

async function identityForSubscription(
  env: AppEnv,
  subscription: UnknownRecord,
): Promise<{ userId: string; plan: PaidPlan; productId: string; customerId: string | null }> {
  const subscriptionId = stringValue(subscription.id);
  if (!subscriptionId) throw new Error("Creem event is missing subscription id");
  const metadata = metadataOf(subscription);
  const customer = customerOf(subscription);
  const userId = await findBillingUserId(env, {
    metadataUserId: stringValue(metadata.userId),
    subscriptionId,
    customerId: customer.id,
    email: customer.email,
  });
  if (!userId) throw new Error("Could not map Creem subscription to a user");

  const productId = productIdOf(subscription);
  const metadataPlan = stringValue(metadata.plan);
  const plan =
    planFromProduct(env, productId) ??
    (metadataPlan === "monthly" || metadataPlan === "annual" ? metadataPlan : null) ??
    (await findPlanForSubscription(env, subscriptionId));
  if (!plan) throw new Error("Could not map Creem product to a plan");
  return {
    userId,
    plan,
    productId:
      productId ?? (plan === "monthly" ? env.CREEM_PRODUCT_MONTHLY : env.CREEM_PRODUCT_ANNUAL),
    customerId: customer.id,
  };
}

async function syncSubscriptionEvent(
  env: AppEnv,
  event: CreemEvent,
  subscription: UnknownRecord,
  status: BillingStatus,
): Promise<void> {
  const subscriptionId = stringValue(subscription.id);
  if (!subscriptionId) throw new Error("Creem event is missing subscription id");
  const identity = await identityForSubscription(env, subscription);
  const currentPeriodEnd = stringValue(subscription.current_period_end_date);
  const cancelAtPeriodEnd =
    status === "scheduled_cancel" ||
    (status === "canceled" &&
      Boolean(currentPeriodEnd && new Date(currentPeriodEnd).getTime() > Date.now()));
  const applied = await upsertSubscription(env, {
    subscriptionId,
    ...identity,
    status,
    currentPeriodEnd,
    cancelAtPeriodEnd,
    canceledAt: stringValue(subscription.canceled_at),
    eventAt: isoEventTime(event),
  });
  if (!applied) return;

  if (status === "scheduled_cancel" || status === "past_due") {
    await syncEntitlementPeriod(env, identity.userId, identity.plan, currentPeriodEnd);
  }
  if (status === "canceled") {
    if (currentPeriodEnd && new Date(currentPeriodEnd).getTime() > Date.now()) {
      await syncEntitlementPeriod(env, identity.userId, identity.plan, currentPeriodEnd);
    } else {
      await revokeEntitlementForSubscription(env, subscriptionId);
    }
  }
  if (
    status === "expired" ||
    status === "paused" ||
    status === "refunded" ||
    status === "disputed"
  ) {
    await revokeEntitlementForSubscription(env, subscriptionId);
  }
}

async function processEvent(env: AppEnv, event: CreemEvent): Promise<void> {
  const object = record(event.object);
  const eventType = event.eventType;

  if (eventType === "checkout.completed") {
    const requestId = stringValue(object.request_id);
    if (!requestId) throw new Error("Creem checkout is missing request_id");
    const order = record(object.order);
    const subscriptionValue = object.subscription;
    const subscription = record(subscriptionValue);
    const subscriptionId = objectId(subscriptionValue);
    const customerId = objectId(object.customer) ?? objectId(order.customer) ?? objectId(subscription.customer);
    const local = await env.DB.prepare(
      `SELECT user_id, plan, product_id, mode
         FROM orders WHERE request_id = ?1 AND provider = 'creem' LIMIT 1`,
    )
      .bind(requestId)
      .first<{ user_id: string; plan: string; product_id: string; mode: string }>();
    if (!local) return;
    const checkoutMetadata = metadataOf(object);
    const checkoutProductId =
      productIdOf(subscription) ?? objectId(object.product) ?? objectId(order.product);
    const checkoutMode = stringValue(object.mode);
    if (
      stringValue(checkoutMetadata.userId) !== local.user_id ||
      stringValue(checkoutMetadata.plan) !== local.plan ||
      checkoutProductId !== local.product_id ||
      (checkoutMode !== null && checkoutMode !== local.mode)
    ) {
      throw new Error("Creem checkout does not match the local order contract");
    }
    const matchedCheckout = await recordCheckoutCompleted(env, {
      requestId,
      checkoutId: stringValue(object.id),
      orderId: stringValue(order.id),
      transactionId: objectId(order.transaction),
      subscriptionId,
      customerId,
      ...checkoutOrderFinancials(object.order),
    });
    // Signed dashboard samples and out-of-band Creem payment links do not have
    // a server-created local request. Acknowledge them without granting access;
    // retrying cannot create the missing local order and would only add noise.
    if (!matchedCheckout) return;
    if (local.plan === CREDIT_PACK_PLAN) {
      const providerOrderId = stringValue(order.id);
      if (!providerOrderId || checkoutProductId !== env.CREEM_PRODUCT_CREDITS) {
        throw new Error("Creem credit checkout is missing the allowlisted product or order");
      }
      await grantCreditPack(env, {
        userId: local.user_id,
        requestId,
        productId: checkoutProductId,
        providerOrderId,
      });
      return;
    }
    if (subscriptionId) {
      const userId = await findBillingUserId(env, {
        metadataUserId: stringValue(checkoutMetadata.userId),
        subscriptionId,
        customerId,
      });
      const productId = productIdOf(subscription) ?? objectId(object.product) ?? objectId(order.product);
      const plan = planFromProduct(env, productId);
      if (userId && plan && productId) {
        await upsertSubscription(env, {
          subscriptionId,
          userId,
          plan,
          productId,
          customerId,
          status: "pending",
          currentPeriodEnd: stringValue(subscription.current_period_end_date),
          eventAt: isoEventTime(event),
        });
      }
    }
    return;
  }

  if (eventType === "subscription.paid") {
    const subscriptionId = stringValue(object.id);
    if (!subscriptionId) throw new Error("Paid event is missing subscription id");
    const identity = await identityForSubscription(env, object);
    await grantEntitlement(env, {
      subscriptionId,
      ...identity,
      status: "active",
      currentPeriodEnd:
        stringValue(object.current_period_end_date) ?? fallbackPeriodEnd(identity.plan),
      cancelAtPeriodEnd: false,
      eventAt: isoEventTime(event),
    });
    return;
  }

  const directStatuses: Record<string, BillingStatus> = {
    "subscription.active": "active",
    "subscription.trialing": "trialing",
    "subscription.scheduled_cancel": "scheduled_cancel",
    "subscription.unpaid": "past_due",
    "subscription.past_due": "past_due",
    "subscription.canceled": "canceled",
    "subscription.expired": "expired",
    "subscription.paused": "paused",
  };
  if (eventType && directStatuses[eventType]) {
    await syncSubscriptionEvent(env, event, object, directStatuses[eventType]);
    return;
  }
  if (eventType === "subscription.update") {
    await syncSubscriptionEvent(env, event, object, statusOf(object.status, "active"));
    return;
  }

  if (eventType === "refund.created") {
    const transaction = record(object.transaction);
    const refundAmount = Number(object.refund_amount ?? 0);
    const paidAmount = Number(transaction.amount_paid ?? transaction.amount ?? 0);
    const subscription = record(object.subscription);
    if (stringValue(subscription.id) && paidAmount > 0 && refundAmount >= paidAmount) {
      await syncSubscriptionEvent(env, event, subscription, "refunded");
      return;
    }
    const providerTransactionId = stringValue(transaction.id);
    const providerOrderId = objectId(transaction.order) ?? stringValue(transaction.order_id) ?? objectId(object.order);
    if (paidAmount > 0 && refundAmount >= paidAmount) {
      if (providerTransactionId) {
        await revokeCreditGrantByProviderTransaction(env, providerTransactionId, "refund");
      } else if (providerOrderId) {
        await revokeCreditGrantByProviderOrder(env, providerOrderId, "refund");
      }
    }
    return;
  }

  if (eventType === "dispute.created") {
    const subscription = record(object.subscription);
    if (stringValue(subscription.id)) {
      await syncSubscriptionEvent(env, event, subscription, "disputed");
      return;
    }
    const transaction = record(object.transaction);
    const providerTransactionId = stringValue(transaction.id);
    const providerOrderId = objectId(transaction.order) ?? stringValue(transaction.order_id) ?? objectId(object.order);
    if (providerTransactionId) {
      await revokeCreditGrantByProviderTransaction(env, providerTransactionId, "dispute");
    } else if (providerOrderId) {
      await revokeCreditGrantByProviderOrder(env, providerOrderId, "dispute");
    }
  }
}

export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const declaredLength = Number(req.headers.get("content-length") ?? 0);
  if (Number.isFinite(declaredLength) && declaredLength > 1_000_000) {
    return json({ error: "payload too large" }, 413);
  }
  const rawBody = await req.text();
  if (rawBody.length > 1_000_000) return json({ error: "payload too large" }, 413);
  const valid = await verifyCreemWebhook(
    rawBody,
    req.headers.get("creem-signature"),
    env.CREEM_WEBHOOK_SECRET,
  ).catch(() => false);
  if (!valid) return json({ error: "invalid signature" }, 401);

  let event: CreemEvent;
  try {
    event = JSON.parse(rawBody) as CreemEvent;
  } catch {
    return json({ error: "invalid event" }, 400);
  }
  if (!event.id || !event.eventType || !event.object) {
    return json({ error: "invalid event" }, 400);
  }
  // Creem's production dashboard can send signed sample events whose object is
  // explicitly marked `mode: "test"`. Prove delivery without mutating billing
  // state or requiring the sample request_id/customer to exist in production.
  if (isProductionDashboardTestEvent(env, event.object)) {
    return json({ ok: true, test: true });
  }
  if (!(await beginWebhookEvent(env, event.id, event.eventType))) {
    return json({ ok: true, duplicate: true });
  }

  try {
    await processEvent(env, event);
    await completeWebhookEvent(env, event.id);
    return json({ ok: true });
  } catch (error) {
    await failWebhookEvent(env, event.id, error);
    console.error("creem webhook error", { eventId: event.id, eventType: event.eventType, error });
    return json({ error: "webhook processing failed" }, 500);
  }
}
