import assert from "node:assert/strict";
import test from "node:test";
import {
  checkoutOrderFinancials,
  checkoutMatchesLocalPurchase,
  recordCheckoutCompleted,
  type LocalCheckoutForReconcile,
} from "../src/server/billing";
import type { AppEnv } from "../src/server/env";

const local: LocalCheckoutForReconcile = {
  request_id: "rt_server_created",
  plan: "monthly",
  product_id: "prod_monthly",
  mode: "prod",
};

function checkout(overrides: Record<string, unknown> = {}) {
  return {
    id: "checkout_123",
    status: "completed",
    mode: local.mode,
    request_id: local.request_id,
    metadata: { userId: "user-a", plan: local.plan },
    subscription: {
      id: "subscription_123",
      status: "active",
      product: { id: local.product_id },
    },
    ...overrides,
  };
}

test("reconcile accepts only a completed server-matched Creem checkout", () => {
  assert.equal(checkoutMatchesLocalPurchase(checkout(), "user-a", local), true);
});

test("reconcile accepts a completed one-time checkout without a subscription", () => {
  const creditLocal: LocalCheckoutForReconcile = {
    request_id: "rt_credit",
    plan: "credits_200",
    product_id: "prod_credits",
    mode: "prod",
  };
  assert.equal(
    checkoutMatchesLocalPurchase(
      {
        id: "checkout_credit",
        status: "completed",
        mode: "prod",
        request_id: creditLocal.request_id,
        metadata: { userId: "user-a", plan: creditLocal.plan },
        product: { id: creditLocal.product_id },
        order: { id: "order_credit" },
      },
      "user-a",
      creditLocal,
    ),
    true,
  );
});

test("reconcile rejects a checkout from the wrong Creem environment", () => {
  assert.equal(checkoutMatchesLocalPurchase(checkout({ mode: "test" }), "user-a", local), false);
});

test("reconcile rejects a checkout belonging to another user", () => {
  assert.equal(checkoutMatchesLocalPurchase(checkout(), "user-b", local), false);
});

test("reconcile rejects browser-influenced plan and request mismatches", () => {
  assert.equal(
    checkoutMatchesLocalPurchase(
      checkout({ metadata: { userId: "user-a", plan: "annual" } }),
      "user-a",
      local,
    ),
    false,
  );
  assert.equal(
    checkoutMatchesLocalPurchase(checkout({ request_id: "attacker-request" }), "user-a", local),
    false,
  );
});

test("reconcile rejects mismatched products and non-entitled subscription states", () => {
  assert.equal(
    checkoutMatchesLocalPurchase(
      checkout({
        subscription: {
          id: "subscription_123",
          status: "active",
          product: { id: "other-product" },
        },
      }),
      "user-a",
      local,
    ),
    false,
  );
  assert.equal(
    checkoutMatchesLocalPurchase(
      checkout({
        subscription: {
          id: "subscription_123",
          status: "canceled",
          product: { id: local.product_id },
        },
      }),
      "user-a",
      local,
    ),
    false,
  );
});

test("checkout completion reports whether a server-created order was matched", async () => {
  const bindings: unknown[][] = [];
  const envWithChanges = (changes: number) =>
    ({
      DB: {
        prepare: () => ({
          bind: (...values: unknown[]) => {
            bindings.push(values);
            return {
              run: async () => ({ meta: { changes } }),
            };
          },
        }),
      },
    }) as unknown as AppEnv;
  const completed = {
    requestId: "rt_server_created",
    checkoutId: "checkout_123",
    orderId: "order_123",
    subscriptionId: "subscription_123",
    customerId: "customer_123",
    amount: 800,
    currency: "usd",
  };

  assert.equal(await recordCheckoutCompleted(envWithChanges(1), completed), true);
  assert.equal(await recordCheckoutCompleted(envWithChanges(0), completed), false);
  assert.deepEqual(bindings[0]?.slice(-2), [800, "USD"]);
});

test("checkout order financials accept only non-negative minor units and ISO-like currency", () => {
  assert.deepEqual(checkoutOrderFinancials({ amount: 800, currency: "usd" }), {
    amount: 800,
    currency: "USD",
  });
  assert.deepEqual(checkoutOrderFinancials({ amount: -1, currency: "US dollars" }), {
    amount: null,
    currency: null,
  });
});
