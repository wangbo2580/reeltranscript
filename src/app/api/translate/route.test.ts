import { afterEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  funnel: vi.fn(async () => {}),
  reserve: vi.fn(async () => ({ ok: true as const })),
  translate: vi.fn(async (segments: unknown) => segments),
  refund: vi.fn(async () => {}),
  signedIn: false,
  creditJobAccessible: false,
  claimCreditTranslation: vi.fn(async () => true),
}));

vi.mock("@/server/env", () => ({ getEnv: () => ({}), intVar: (_: unknown, fallback: number) => fallback }));
vi.mock("@/server/auth", () => ({ currentUser: async () => mocks.signedIn ? { id: "test-user" } : null, isPro: () => false }));
vi.mock("@/server/ratelimit", () => ({ reserveTranslationSlot: mocks.reserve, refundTranslationDaily: mocks.refund }));
vi.mock("@/server/metrics", () => ({ recordFunnelEvent: mocks.funnel, recordMetricSafely: async (operation: Promise<void>) => operation }));
vi.mock("@/server/translate", () => ({
  translateSegments: mocks.translate,
  TranslationError: class extends Error { constructor(message: string, readonly status: number) { super(message); } },
}));
vi.mock("@/server/credits", () => ({
  canAccessCreditJob: async () => mocks.creditJobAccessible,
  claimCreditTranslation: mocks.claimCreditTranslation,
  releaseCreditTranslationClaim: async () => {},
}));

import { POST } from "./route";

const attribution = { trafficClass: "natural", sourceClass: "chatgpt", landingFamily: "translator" };
const segments = [{ start: 0, end: 1, text: "hello" }];
const request = (body: Record<string, unknown>) => new Request("https://reeltranscript.com/api/translate", {
  method: "POST",
  body: JSON.stringify({ ...body, attribution }),
});

afterEach(() => {
  vi.clearAllMocks();
  mocks.signedIn = false;
  mocks.creditJobAccessible = false;
  mocks.reserve.mockResolvedValue({ ok: true });
});

it("records early validation failures with attribution before a provider call", async () => {
  const response = await POST(request({ segments: [], targetLanguage: "English" }));
  expect(response.status).toBe(400);
  expect(mocks.funnel).toHaveBeenCalledWith({}, expect.objectContaining({
    event: "translation_failed", reason: "invalid_segments", attribution,
  }));
  expect(mocks.reserve).not.toHaveBeenCalled();
  expect(mocks.translate).not.toHaveBeenCalled();
});

it("records the free daily limit and returns a recoverable reason", async () => {
  mocks.reserve.mockResolvedValueOnce({ ok: false, reason: "daily", dailyLimit: 1 } as never);
  const response = await POST(request({ segments, targetLanguage: "English" }));
  expect(response.status).toBe(429);
  expect(await response.json()).toMatchObject({
    reason: "daily_limit",
    upgradeEligible: true,
    creditPackEligible: false, // Packs cover their own jobs only, never a previous free one.
  });
  expect(mocks.funnel).toHaveBeenCalledWith({}, expect.objectContaining({
    event: "translation_failed", reason: "daily_limit", attribution,
  }));
  expect(mocks.translate).not.toHaveBeenCalled();
});

it("preserves attribution on a completed translation", async () => {
  const response = await POST(request({ segments, targetLanguage: "English" }));
  expect(response.status).toBe(200);
  expect(mocks.funnel).toHaveBeenCalledWith({}, expect.objectContaining({
    event: "translation_completed", attribution,
  }));
});

it("treats the translation included with a credit-funded transcript as paid", async () => {
  mocks.signedIn = true;
  mocks.creditJobAccessible = true;
  const response = await POST(request({
    segments,
    targetLanguage: "English",
    creditJobId: "credit-job-test",
  }));
  expect(response.status).toBe(200);
  expect(mocks.claimCreditTranslation).toHaveBeenCalledWith({}, "test-user", "credit-job-test");
  expect(mocks.reserve).toHaveBeenCalledWith({}, expect.any(String), true, expect.any(Date));
});
