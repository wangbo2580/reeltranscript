import assert from "node:assert/strict";
import test from "node:test";
import {
  attachProviderCheckout,
  checkoutMatchesLocalPending,
  createPendingCheckout,
  findLatestPendingCheckout,
  getCheckoutRecoveryPrompt,
  markStaleCheckoutEngagement,
  parseCheckoutAbandonmentReason,
  recordCheckoutAbandonmentReason,
  type PendingCheckout,
} from "../src/server/billing";
import type { CreemCheckout } from "../src/server/creem";
import type { AppEnv } from "../src/server/env";

const local: PendingCheckout = {
  requestId: "rt_11111111-1111-4111-8111-111111111111",
  checkoutId: "checkout_123",
  checkoutUrl: "https://checkout.creem.io/checkout_123",
  plan: "monthly",
  productId: "prod_monthly",
  createdAt: "2026-09-13 00:00:00",
  engagementStatus: "abandoned",
  attribution: { trafficClass: "natural", sourceClass: "direct", landingFamily: "home" },
};

function pendingCheckout(overrides: Partial<CreemCheckout> = {}): CreemCheckout {
  return {
    id: local.checkoutId ?? undefined,
    mode: "prod",
    status: "pending",
    checkout_url: local.checkoutUrl ?? undefined,
    request_id: local.requestId,
    metadata: { userId: "user-a", plan: local.plan },
    product: local.productId,
    ...overrides,
  };
}

test("resumes only a provider checkout bound to the same user, request, plan, product, and mode", () => {
  assert.equal(checkoutMatchesLocalPending(pendingCheckout(), "user-a", local, "prod"), true);
  assert.equal(checkoutMatchesLocalPending(pendingCheckout(), "user-b", local, "prod"), false);
  assert.equal(
    checkoutMatchesLocalPending(pendingCheckout({ request_id: "rt_other" }), "user-a", local, "prod"),
    false,
  );
  assert.equal(
    checkoutMatchesLocalPending(pendingCheckout({ product: "prod_annual" }), "user-a", local, "prod"),
    false,
  );
  assert.equal(
    checkoutMatchesLocalPending(pendingCheckout({ mode: "test" }), "user-a", local, "prod"),
    false,
  );
  assert.equal(
    checkoutMatchesLocalPending(pendingCheckout({ status: "completed" }), "user-a", local, "prod"),
    false,
  );
});

test("checkout abandonment reasons are a closed, privacy-safe enumeration", () => {
  assert.equal(parseCheckoutAbandonmentReason("tax_or_total"), "tax_or_total");
  assert.equal(parseCheckoutAbandonmentReason("technical_error"), "technical_error");
  assert.equal(parseCheckoutAbandonmentReason("card number 4242"), null);
  assert.equal(parseCheckoutAbandonmentReason({ reason: "not_ready" }), null);
});

test("pending checkout reservation is conditional so concurrent clicks cannot create duplicate local rows", async () => {
  let statement = "";
  let bindings: unknown[] = [];
  const env = {
    CREEM_MODE: "prod",
    DB: {
      prepare: (sql: string) => {
        statement = sql;
        return {
          bind: (...values: unknown[]) => {
            bindings = values;
            return { run: async () => ({ meta: { changes: 1 } }) };
          },
        };
      },
    },
  } as unknown as AppEnv;

  const requestId = await createPendingCheckout(env, {
    userId: "user-a",
    plan: "monthly",
    productId: "prod_monthly",
    attribution: { trafficClass: "natural", sourceClass: "direct", landingFamily: "home" },
  });
  assert.match(requestId ?? "", /^rt_[0-9a-f-]{36}$/i);
  assert.match(statement, /WHERE NOT EXISTS/);
  assert.match(statement, /AND plan = \?5 AND status = 'pending'/);
  assert.deepEqual(bindings.slice(2), [
    "user-a",
    "prod",
    "monthly",
    "prod_monthly",
    "natural",
    "direct",
    "home",
  ]);

  const racedEnv = {
    CREEM_MODE: "prod",
    DB: {
      prepare: () => ({
        bind: () => ({ run: async () => ({ meta: { changes: 0 } }) }),
      }),
    },
  } as unknown as AppEnv;
  assert.equal(
    await createPendingCheckout(racedEnv, {
      userId: "user-a",
      plan: "monthly",
      productId: "prod_monthly",
      attribution: { trafficClass: "release_qa", sourceClass: "direct", landingFamily: "batch" },
    }),
    null,
  );
});

test("a pending subscription does not block a different one-time pack checkout", async () => {
  let statement = "";
  let bindings: unknown[] = [];
  const env = {
    CREEM_MODE: "prod",
    DB: {
      prepare: (sql: string) => {
        statement = sql;
        return {
          bind: (...values: unknown[]) => {
            bindings = values;
            return { first: async () => null };
          },
        };
      },
    },
  } as unknown as AppEnv;

  assert.equal(await findLatestPendingCheckout(env, "user-a", "credits_200"), null);
  assert.match(statement, /\?3 IS NULL OR plan = \?3/);
  assert.deepEqual(bindings, ["user-a", "prod", "credits_200"]);
});

test("checkout URL and abandonment feedback writes stay server-bound", async () => {
  const statements: string[] = [];
  const bindings: unknown[][] = [];
  const env = {
    CREEM_MODE: "prod",
    DB: {
      prepare: (sql: string) => {
        statements.push(sql);
        return {
          bind: (...values: unknown[]) => {
            bindings.push(values);
            return { run: async () => ({ meta: { changes: 1 } }) };
          },
        };
      },
    },
  } as unknown as AppEnv;

  await attachProviderCheckout(
    env,
    local.requestId,
    local.checkoutId ?? "",
    local.checkoutUrl ?? "",
  );
  assert.match(statements[0], /provider_checkout_url/);
  assert.deepEqual(bindings[0], [local.requestId, local.checkoutId, local.checkoutUrl]);

  assert.equal(
    await recordCheckoutAbandonmentReason(env, {
      userId: "user-a",
      requestId: local.requestId,
      reason: "payment_verification",
    }),
    true,
  );
  assert.match(statements[1], /user_id = \?2/);
  assert.match(statements[1], /checkout_engagement_status = 'abandoned'/);
  assert.deepEqual(bindings[1], [local.requestId, "user-a", "payment_verification", "prod", null]);

  assert.equal(await markStaleCheckoutEngagement(env, "user-a"), 1);
  assert.match(statements[2], /status = 'pending'/);
  assert.doesNotMatch(statements[2], /SET status = 'abandoned'/);
});

test("Pro recovery and feedback can be restricted to one-time credits", async () => {
  const statements: string[] = [];
  const bindings: unknown[][] = [];
  const env = {
    CREEM_MODE: "prod",
    DB: {
      prepare: (sql: string) => {
        statements.push(sql);
        return {
          bind: (...values: unknown[]) => {
            bindings.push(values);
            return {
              first: async () => null,
              run: async () => ({ meta: { changes: 1 } }),
            };
          },
        };
      },
    },
  } as unknown as AppEnv;

  assert.equal(await getCheckoutRecoveryPrompt(env, "user-a", true, "credits_200"), null);
  assert.match(statements[0], /\?4 IS NULL OR plan = \?4/);
  assert.deepEqual(bindings[0], ["user-a", "prod", 1, "credits_200"]);

  assert.equal(await recordCheckoutAbandonmentReason(env, {
    userId: "user-a",
    requestId: local.requestId,
    reason: "not_ready",
    plan: "credits_200",
  }), true);
  assert.match(statements[1], /\?5 IS NULL OR plan = \?5/);
  assert.deepEqual(bindings[1], [local.requestId, "user-a", "not_ready", "prod", "credits_200"]);
});
