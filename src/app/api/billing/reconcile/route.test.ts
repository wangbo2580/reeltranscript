import { afterEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  user: { id: "user_test" } as { id: string } | null,
  plan: "credits_200" as string,
  checkout: vi.fn(async () => ({ id: "ch_test_123", status: "completed" })),
  reconcile: vi.fn(async () => true),
}));

vi.mock("@/server/env", () => ({ getEnv: () => ({
  CREEM_MODE: "test",
  DB: { prepare: () => ({ bind: () => ({ first: async () => ({ plan: mocks.plan }) }) }) },
}) }));
vi.mock("@/server/auth", () => ({ currentUser: async () => mocks.user, isPro: () => false }));
vi.mock("@/server/billing", () => ({ reconcileCheckout: mocks.reconcile }));
vi.mock("@/server/creem", () => ({ getCreemCheckout: mocks.checkout }));
vi.mock("@/server/credits", () => ({ getCreditSummary: async () => ({ availableMinutes: 200 }) }));

import { POST } from "./route";

afterEach(() => {
  mocks.user = { id: "user_test" };
  mocks.plan = "credits_200";
  vi.clearAllMocks();
});

it("reports the server-owned completed plan after a matched checkout", async () => {
  const response = await POST(new Request("https://reeltranscript.com/api/billing/reconcile", {
    method: "POST", body: JSON.stringify({ checkoutId: "ch_test_123" }),
  }));
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ reconciled: true, reconciledPlan: "credits_200" });
});

it("never reports credit purchase for an unrelated completed plan", async () => {
  mocks.plan = "monthly";
  const response = await POST(new Request("https://reeltranscript.com/api/billing/reconcile", {
    method: "POST", body: JSON.stringify({ checkoutId: "ch_test_123" }),
  }));
  expect(await response.json()).toMatchObject({ reconciled: true, reconciledPlan: "monthly" });
});

it("does not query Creem when the browser is unauthenticated", async () => {
  mocks.user = null;
  const response = await POST(new Request("https://reeltranscript.com/api/billing/reconcile", {
    method: "POST", body: JSON.stringify({ checkoutId: "ch_test_123" }),
  }));
  expect(response.status).toBe(401);
  expect(mocks.checkout).not.toHaveBeenCalled();
});
