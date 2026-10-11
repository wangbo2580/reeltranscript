import assert from "node:assert/strict";
import test from "node:test";
import {
  isConfirmedPurchaseReconcile,
  parsePendingCreemCheckout,
  parseRecentCheckoutDeparture,
  RECENT_CHECKOUT_TTL_MS,
} from "../src/lib/checkout-session";

test("purchase success requires this checkout's expected server-owned product", () => {
  assert.equal(isConfirmedPurchaseReconcile(true, { reconciled: true, reconciledPlan: "credits_200" }, "credits_200"), true);
  assert.equal(isConfirmedPurchaseReconcile(true, { reconciled: true, reconciledPlan: "monthly" }, "credits_200"), false);
  assert.equal(isConfirmedPurchaseReconcile(true, { reconciled: true, reconciledPlan: "monthly" }, "monthly"), true);
  assert.equal(isConfirmedPurchaseReconcile(true, { reconciled: true, reconciledPlan: "credits_200" }, "monthly"), false);
  assert.equal(isConfirmedPurchaseReconcile(true, { reconciled: true }, "monthly"), false);
  assert.equal(isConfirmedPurchaseReconcile(false, { reconciled: true, reconciledPlan: "credits_200" }, "credits_200"), false);
});

test("accepts only recent, plan-bound checkout hints for server-side reconciliation", () => {
  const now = Date.now();
  const hint = JSON.stringify({ version: 1, createdAt: now, checkoutId: "ch_test_123", plan: "credits_200" });
  assert.equal(parsePendingCreemCheckout(hint, "credits_200", now)?.checkoutId, "ch_test_123");
  assert.equal(parsePendingCreemCheckout(hint, "monthly", now), null);
  assert.equal(parsePendingCreemCheckout(hint, "credits_200", now + RECENT_CHECKOUT_TTL_MS + 1), null);
  assert.equal(parsePendingCreemCheckout(hint.replace("ch_test_123", "../../bad"), "credits_200", now), null);
});

test("accepts only a recent checkout departure timestamp", () => {
  const now = Date.now();
  assert.equal(parseRecentCheckoutDeparture(String(now - 1_000), now), true);
  assert.equal(parseRecentCheckoutDeparture(String(now + 1), now), false);
  assert.equal(
    parseRecentCheckoutDeparture(String(now - RECENT_CHECKOUT_TTL_MS - 1), now),
    false,
  );
  assert.equal(parseRecentCheckoutDeparture("not-a-time", now), false);
});
