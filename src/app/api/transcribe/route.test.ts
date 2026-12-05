import { afterEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  pro: false,
  signedIn: false,
  availableCredits: 200,
  mediaDurationSec: 30,
  refundFree: vi.fn(),
  refundPro: vi.fn(),
  reserveFree: vi.fn(async () => ({ ok: true })),
  reserveCredits: vi.fn(async () => ({ id: "test-reservation" })),
  releaseCredits: vi.fn(),
  funnel: vi.fn(),
}));
vi.mock("@/server/env", () => ({ getEnv: () => ({}), intVar: (_: unknown, fallback: number) => fallback }));
vi.mock("@/server/auth", () => ({ currentUser: async () => mocks.pro || mocks.signedIn ? { id: "test-user" } : null, isPro: () => mocks.pro }));
vi.mock("@/server/ratelimit", () => ({ reserveFreeSlot: mocks.reserveFree, refundDaily: mocks.refundFree }));
vi.mock("@/server/credits", () => ({
  billableCreditMinutes: (seconds: number) => Math.ceil(seconds / 60),
  consumeCreditReservation: vi.fn(),
  getCreditSummary: async () => ({ availableMinutes: mocks.availableCredits }),
  releaseCreditReservation: mocks.releaseCredits,
  reserveCreditMinutes: mocks.reserveCredits,
}));
vi.mock("@/server/usage", () => ({
  billableDurationSeconds: Math.ceil, PRO_MONTHLY_MINUTE_LIMIT: 900,
  reserveProMonthly: async () => ({ month: "test-month" }), reserveProDuration: async () => 30,
  refundProMonthly: mocks.refundPro, releaseProDuration: vi.fn(),
}));
vi.mock("@/server/uploads", () => ({ isOwnedLiveUpload: vi.fn(), removeUpload: vi.fn(), uploadOwnerHash: vi.fn() }));
vi.mock("@/server/media", () => ({
  MediaResolveError: class extends Error {},
  resolveMediaUrl: async () => ({ mediaUrl: "https://private.example/secret", platform: "tiktok", provider: "test", durationSec: mocks.mediaDurationSec }),
}));
vi.mock("@/server/metrics", () => ({
  recordFunnelEvent: mocks.funnel, recordMetricSafely: async (p: unknown) => p,
  recordTranscriptionAttempt: vi.fn(), recordTranscriptionSuccess: vi.fn(),
}));
import { POST } from "./route";
afterEach(() => {
  mocks.pro = false;
  mocks.signedIn = false;
  mocks.availableCredits = 200;
  mocks.mediaDurationSec = 30;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});
it.each([false, true])("refunds failed ASR once for pro=%s and returns a safe support reference", async (pro) => {
  mocks.pro = pro;
  // No key in mocked env: exercises the real adapter's safe configuration error.
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
  const res = await POST(new Request("https://reeltranscript.com/api/transcribe", { method: "POST", body: JSON.stringify({ url: "https://www.tiktok.com/@test/video/1234567890123456789" }) }));
  const body = await res.json();
  expect(res.status).toBe(503);
  expect(body).toMatchObject({ reason: "not_configured", stage: "transcription" });
  expect(body.reference).toMatch(/^[a-f0-9-]{36}$/);
  expect(body.error).toContain("not counted against your allowance");
  expect(pro ? mocks.refundPro : mocks.refundFree).toHaveBeenCalledTimes(1);
  expect(pro ? mocks.refundFree : mocks.refundPro).not.toHaveBeenCalled();
  if (pro) expect(mocks.refundPro).toHaveBeenCalledWith({}, "test-user", { month: "test-month" }, 30);
  expect(JSON.stringify(log.mock.calls)).not.toMatch(/private|secret|test-user/);
  expect(mocks.funnel).toHaveBeenCalledWith({}, expect.objectContaining({ reason: "not_configured", event: "transcription_failed" }));
  expect(fetcher).not.toHaveBeenCalled();
});

it("uses paid minute credits when a signed-in user explicitly resumes a short video", async () => {
  mocks.signedIn = true;
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  const res = await POST(new Request("https://reeltranscript.com/api/transcribe", {
    method: "POST",
    body: JSON.stringify({
      url: "https://www.tiktok.com/@test/video/1234567890123456789",
      useCredits: true,
    }),
  }));
  expect(res.status).toBe(503); // Mock ASR has no key; reservation must be refunded.
  expect(mocks.reserveFree).not.toHaveBeenCalled();
  expect(mocks.reserveCredits).toHaveBeenCalledWith({}, "test-user", 1);
  expect(mocks.releaseCredits).toHaveBeenCalledTimes(1);
  expect(mocks.refundFree).not.toHaveBeenCalled();
});

it("does not allow anonymous callers to select paid minute credits", async () => {
  const res = await POST(new Request("https://reeltranscript.com/api/transcribe", {
    method: "POST",
    body: JSON.stringify({
      url: "https://www.tiktok.com/@test/video/1234567890123456789",
      useCredits: true,
    }),
  }));
  expect(res.status).toBe(401);
  expect(mocks.reserveFree).not.toHaveBeenCalled();
  expect(mocks.reserveCredits).not.toHaveBeenCalled();
});

it("rejects an explicit credit request with no balance before resolving media", async () => {
  mocks.signedIn = true;
  mocks.availableCredits = 0;
  const res = await POST(new Request("https://reeltranscript.com/api/transcribe", {
    method: "POST",
    body: JSON.stringify({
      url: "https://www.tiktok.com/@test/video/1234567890123456789",
      useCredits: true,
    }),
  }));
  expect(res.status).toBe(402);
  expect(await res.json()).toMatchObject({ reason: "credit_balance_insufficient" });
  expect(mocks.reserveFree).not.toHaveBeenCalled();
  expect(mocks.reserveCredits).not.toHaveBeenCalled();
});

it("rejects the anonymous fourth daily transcription with a structured upgrade response", async () => {
  mocks.reserveFree.mockResolvedValueOnce({ ok: false, status: 429, reason: "daily", dailyLimit: 3 });
  const res = await POST(new Request("https://reeltranscript.com/api/transcribe", {
    method: "POST",
    body: JSON.stringify({ url: "https://www.tiktok.com/@test/video/1234567890123456789" }),
  }));
  const body = await res.json();
  expect(res.status).toBe(429);
  expect(body).toMatchObject({
    stage: "quota",
    reason: "free_daily_limit",
    upgradeUrl: "/#pricing",
    upgradeEligible: true,
    creditPackEligible: true,
    dailyLimit: 3,
  });
  expect(body.error).toContain("$4.99");
  expect(body.error).toContain("$8/month");
  expect(body.error).toContain("$59/year");
  // The over-limit attempt is refused before anything is reserved or spent.
  expect(mocks.refundFree).not.toHaveBeenCalled();
  expect(mocks.reserveCredits).not.toHaveBeenCalled();
});

it("rejects free videos over 5 minutes with a structured duration response and refunds the slot", async () => {
  mocks.mediaDurationSec = 600;
  const res = await POST(new Request("https://reeltranscript.com/api/transcribe", {
    method: "POST",
    body: JSON.stringify({ url: "https://www.tiktok.com/@test/video/1234567890123456789" }),
  }));
  const body = await res.json();
  expect(res.status).toBe(400);
  expect(body).toMatchObject({
    stage: "duration_gate",
    reason: "free_duration_limit",
    upgradeUrl: "/#pricing",
    upgradeEligible: true,
    creditPackEligible: true,
    maxDurationSec: 300,
  });
  expect(mocks.refundFree).toHaveBeenCalledTimes(1); // the reserved free slot is handed back
  expect(mocks.reserveCredits).not.toHaveBeenCalled();
});

it("does not apply the free duration cap to Pro users", async () => {
  mocks.pro = true;
  mocks.mediaDurationSec = 600;
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  const res = await POST(new Request("https://reeltranscript.com/api/transcribe", {
    method: "POST",
    body: JSON.stringify({ url: "https://www.tiktok.com/@test/video/1234567890123456789" }),
  }));
  const body = await res.json();
  // Mocked ASR is unconfigured — the point is that a 600s Pro request passes
  // the free duration gate instead of being rejected at 300 seconds.
  expect(res.status).toBe(503);
  expect(body.reason).toBe("not_configured");
  expect(mocks.reserveFree).not.toHaveBeenCalled();
});

it("bills paid minute credits for signed-in users over the free duration cap", async () => {
  mocks.signedIn = true;
  mocks.mediaDurationSec = 600;
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  const res = await POST(new Request("https://reeltranscript.com/api/transcribe", {
    method: "POST",
    body: JSON.stringify({ url: "https://www.tiktok.com/@test/video/1234567890123456789" }),
  }));
  expect(res.status).toBe(503); // downstream ASR unavailable; credits were spent then released
  expect(mocks.reserveCredits).toHaveBeenCalledWith({}, "test-user", 10);
  expect(mocks.releaseCredits).toHaveBeenCalledTimes(1);
  expect(mocks.refundFree).toHaveBeenCalledTimes(1); // free daily slot refunded when switching to credits
});
