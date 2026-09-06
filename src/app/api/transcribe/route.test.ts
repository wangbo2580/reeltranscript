import { afterEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ pro: false, refundFree: vi.fn(), refundPro: vi.fn(), funnel: vi.fn() }));
vi.mock("@/server/env", () => ({ getEnv: () => ({}), intVar: (_: unknown, fallback: number) => fallback }));
vi.mock("@/server/auth", () => ({ currentUser: async () => mocks.pro ? { id: "test-user" } : null, isPro: () => mocks.pro }));
vi.mock("@/server/ratelimit", () => ({ reserveFreeSlot: async () => ({ ok: true }), refundDaily: mocks.refundFree }));
vi.mock("@/server/usage", () => ({
  billableDurationSeconds: Math.ceil, PRO_MONTHLY_MINUTE_LIMIT: 900,
  reserveProMonthly: async () => ({ month: "test-month" }), reserveProDuration: async () => 30,
  refundProMonthly: mocks.refundPro, releaseProDuration: vi.fn(),
}));
vi.mock("@/server/uploads", () => ({ isOwnedLiveUpload: vi.fn(), removeUpload: vi.fn(), uploadOwnerHash: vi.fn() }));
vi.mock("@/server/media", () => ({
  MediaResolveError: class extends Error {},
  resolveMediaUrl: async () => ({ mediaUrl: "https://private.example/secret", platform: "tiktok", provider: "test", durationSec: 30 }),
}));
vi.mock("@/server/metrics", () => ({
  recordFunnelEvent: mocks.funnel, recordMetricSafely: async (p: unknown) => p,
  recordTranscriptionAttempt: vi.fn(), recordTranscriptionSuccess: vi.fn(),
}));
import { POST } from "./route";
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.clearAllMocks(); });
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
