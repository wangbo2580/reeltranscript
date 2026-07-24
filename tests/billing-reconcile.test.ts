import assert from "node:assert/strict";
import test from "node:test";
import {
  checkoutMatchesLocalPurchase,
  type LocalCheckoutForReconcile,
} from "../src/server/billing";

const local: LocalCheckoutForReconcile = {
  request_id: "rt_server_created",
  plan: "monthly",
  product_id: "prod_monthly",
};

function checkout(overrides: Record<string, unknown> = {}) {
  return {
    id: "checkout_123",
    status: "completed",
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
