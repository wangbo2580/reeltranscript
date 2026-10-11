import assert from "node:assert/strict";
import test from "node:test";
import {
  checkoutPlanFromProduct,
  createCreemCheckout,
  fallbackPeriodEnd,
  isProductionDashboardTestEvent,
  planFromProduct,
  verifyCreemWebhook,
} from "../src/server/creem";
import type { AppEnv } from "../src/server/env";

async function signature(payload: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

test("verifies Creem webhook signatures against the raw body", async () => {
  const body = JSON.stringify({ id: "evt_test", eventType: "subscription.paid" });
  const secret = "test-secret";
  assert.equal(await verifyCreemWebhook(body, await signature(body, secret), secret), true);
  assert.equal(await verifyCreemWebhook(`${body} `, await signature(body, secret), secret), false);
});

test("rejects malformed API keys before an outbound request", async () => {
  const env = { CREEM_API_KEY: "creem_test_valid\nsecret" } as AppEnv;
  await assert.rejects(
    createCreemCheckout(env, {
      productId: "prod_test",
      requestId: "req_test",
      userId: "user_test",
      email: null,
      plan: "credits_200",
    }),
    /CREEM_API_KEY is not configured correctly/,
  );
});

test("requests a checkout-bound success URL without trusting the redirect for entitlement", async () => {
  const originalFetch = globalThis.fetch;
  let requestBody: Record<string, unknown> | null = null;
  globalThis.fetch = async (_url, init) => {
    requestBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    return new Response(JSON.stringify({ id: "ch_test_123", checkout_url: "https://checkout.creem.io/ch_test_123" }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
  try {
    const env = { APP_ORIGIN: "https://reeltranscript.com", CREEM_MODE: "test", CREEM_API_KEY: "creem_test_key" } as AppEnv;
    const result = await createCreemCheckout(env, {
      productId: "prod_test",
      requestId: "req_test",
      userId: "user_test",
      email: null,
      plan: "credits_200",
    });
    assert.equal(result.checkoutId, "ch_test_123");
    assert.equal(requestBody?.success_url, "https://reeltranscript.com/pro/success?purchase=credits_200&checkout_id={checkout_id}");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("maps configured product ids and calculates plan periods", () => {
  const env = {
    CREEM_PRODUCT_MONTHLY: "prod_month",
    CREEM_PRODUCT_ANNUAL: "prod_year",
    CREEM_PRODUCT_CREDITS: "prod_credits",
  } as AppEnv;
  assert.equal(planFromProduct(env, "prod_month"), "monthly");
  assert.equal(planFromProduct(env, "prod_year"), "annual");
  assert.equal(checkoutPlanFromProduct(env, "prod_credits"), "credits_200");
  assert.equal(checkoutPlanFromProduct(env, "prod_unknown"), null);
  assert.equal(fallbackPeriodEnd("annual", new Date("2026-01-01T00:00:00.000Z")), "2027-01-01T00:00:00.000Z");
});

test("ignores only dashboard test events received by the production endpoint", () => {
  const production = { CREEM_MODE: "prod" } as AppEnv;
  const test = { CREEM_MODE: "test" } as AppEnv;
  assert.equal(isProductionDashboardTestEvent(production, { mode: "test" }), true);
  assert.equal(isProductionDashboardTestEvent(production, { mode: "prod" }), false);
  assert.equal(isProductionDashboardTestEvent(test, { mode: "test" }), false);
});

test("fallback billing periods clamp calendar month ends", () => {
  assert.equal(
    fallbackPeriodEnd("monthly", new Date("2026-01-31T12:00:00.000Z")),
    "2026-02-28T12:00:00.000Z",
  );
  assert.equal(
    fallbackPeriodEnd("annual", new Date("2024-02-29T12:00:00.000Z")),
    "2025-02-28T12:00:00.000Z",
  );
});
