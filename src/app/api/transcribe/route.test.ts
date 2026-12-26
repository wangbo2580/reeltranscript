import { PROGRESS_FORMAT, readJob } from "@/lib/job-progress";
import { afterEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  pro: false,
  signedIn: false,
  availableCredits: 200,
  used: vi.fn(async () => ({ count: 0, durationSeconds: 0 })),
  consume: vi.fn(async () => ({ creditJobId: "entitled" })),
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
  consumeCreditReservation: mocks.consume,
  getCreditSummary: async () => ({ availableMinutes: mocks.availableCredits }),
  releaseCreditReservation: mocks.releaseCredits,
  reserveCreditMinutes: mocks.reserveCredits,
}));
vi.mock("@/server/receipts", () => ({
  operationKey: async () => "key",
  runOnce: async (_env: unknown, _id: string, work: () => Promise<Response>) => work(),
}));
vi.mock("@/server/usage", () => ({
  monthlyUsed: mocks.used, PRO_MONTHLY_LIMIT: 300, PRO_MONTHLY_SECOND_LIMIT: 54000,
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
      useCredits: true, confirmedMinutes: 1, requestId: "test-operation-123456",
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
      useCredits: true, confirmedMinutes: 1, requestId: "test-operation-123456",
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
      useCredits: true, confirmedMinutes: 1, requestId: "test-operation-123456",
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

it("asks before spending minutes above the free duration cap", async () => {
  mocks.signedIn = true;
  mocks.mediaDurationSec = 600;
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  const res = await POST(new Request("https://reeltranscript.com/api/transcribe", {
    method: "POST",
    body: JSON.stringify({ url: "https://www.tiktok.com/@test/video/1234567890123456789" }),
  }));
  expect(res.status).toBe(400);
  expect(await res.json()).toMatchObject({ requiredMinutes: 10, upgradeEligible: false });
  expect(mocks.reserveCredits).not.toHaveBeenCalled();
  expect(mocks.refundFree).toHaveBeenCalledTimes(1);
});

import * as library from "@/server/save-transcript";
import * as router from "@/server/asr-router";

const submit = (extra: Record<string, unknown>) => POST(new Request("https://reeltranscript.com/api/transcribe", {
  method: "POST", body: JSON.stringify({
    url: "https://www.tiktok.com/@test/video/1234567890123456789",
    requestId: "test-operation-123456", ...extra,
  }),
}));
const accepted = { useCredits: true, confirmedMinutes: 1 };

it("does not spend an existing balance on the fourth daily request", async () => {
  mocks.signedIn = true;
  mocks.reserveFree.mockResolvedValueOnce({ ok: false, status: 429, reason: "daily", dailyLimit: 3 });
  const response = await submit({});
  expect(response.status).toBe(429);
  expect(await response.json()).toMatchObject({ availableMinutes: 200, upgradeEligible: false });
  expect(mocks.reserveCredits).not.toHaveBeenCalled();
});
it.each([
  [{ useCredits: true }, 409, "credit_confirmation_required"],
  [{ ...accepted, requestId: "short" }, 400, "request_id_required"],
  [{ workflowMode: "batch", batchSize: 4 }, 402, "batch_limit"],
] as const)("rejects invalid consent or batch before any reservation %j", async (body, status, reason) => {
  mocks.signedIn = true;
  const response = await submit(body);
  expect(response.status).toBe(status);
  expect(await response.json()).toMatchObject({ reason });
  expect(mocks.reserveFree).not.toHaveBeenCalled();
  expect(mocks.reserveCredits).not.toHaveBeenCalled();
});
it.each([[0, 422], [61, 409]])("rejects unknown or changed credit estimates before inference %s", async (duration, code) => {
  mocks.signedIn = true;
  mocks.mediaDurationSec = duration;
  expect((await submit(accepted)).status).toBe(code);
  expect(mocks.reserveCredits).not.toHaveBeenCalled();
});
it("does not let a high ceiling bypass the Pro allowance", async () => {
  mocks.pro = true;
  expect((await submit({ ...accepted, confirmedMinutes: 60 })).status).toBe(409);
  expect(mocks.reserveCredits).not.toHaveBeenCalled();
});
it.each([30, 61])("settles only once within the approved ceiling after fallback %s", async durationSec => {
  mocks.signedIn = true;
  vi.spyOn(router, "routeAsr").mockResolvedValueOnce({
    durationSec, transcript: "Hello", segments: [], engine: "fun-asr", timing: "unavailable", fallback: true,
  });
  const res = await submit(accepted);
  expect(mocks.reserveCredits).toHaveBeenCalledTimes(1);
  if (durationSec === 61) {
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ requiredMinutes: 2 });
    expect(mocks.releaseCredits).toHaveBeenCalledTimes(1);
    expect(mocks.consume).not.toHaveBeenCalled();
  } else {
    expect(await res.json()).toMatchObject({ chargedMinutes: 1, creditJobId: "entitled" });
    expect(mocks.consume).toHaveBeenCalledTimes(1);
    expect(mocks.releaseCredits).not.toHaveBeenCalled();
  }
});

it("overlaps start metrics with recognition but joins before reporting completion", async () => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  mocks.funnel.mockImplementation((_env, event) =>
    event.event === "transcription_started" ? pending : undefined,
  );
  const recognize = vi.spyOn(router, "routeAsr").mockResolvedValueOnce({
    durationSec: 30, transcript: "Hello", segments: [], engine: "fun-asr", timing: "unavailable", fallback: false,
  });
  const response = submit({});
  try {
    await vi.waitFor(() => expect(recognize).toHaveBeenCalledTimes(1));
    expect(mocks.reserveFree).toHaveBeenCalledTimes(1);
    expect(mocks.funnel).not.toHaveBeenCalledWith({}, expect.objectContaining({ event: "transcription_completed" }));
  } finally {
    release();
    mocks.funnel.mockReset();
  }
  expect((await response).status).toBe(200);
  expect(mocks.funnel).toHaveBeenCalledWith({}, expect.objectContaining({ event: "transcription_completed" }));
});

it("streams the same single authorized result and ignores anonymous auto-save", async () => {
  const recognize = vi.spyOn(router, "routeAsr").mockImplementationOnce(async (_env, input) => {
    input.report?.("queued");
    input.report?.("recognizing");
    return { durationSec: 30, transcript: "Test", segments: [], engine: "fun-asr" as const,
      timing: "unavailable" as const, fallback: false };
  });
  const res = await POST(new Request("https://reeltranscript.com/api/transcribe", {
    method: "POST", headers: { accept: PROGRESS_FORMAT },
    body: JSON.stringify({ url: "https://www.tiktok.com/@test/video/1234567890123456789",
      requestId: "streamed-test-12345678", saveToLibrary: true }),
  }));
  expect(res.headers.get("content-type")).toBe(PROGRESS_FORMAT);
  const stages: string[] = [];
  const final = await readJob(res, phase => stages.push(phase));
  expect(stages).toEqual(["checking", "resolving", "submitting", "queued", "recognizing", "preparing"]);
  expect(final.status).toBe(200);
  const body = await final.json();
  expect(body.transcript).toBe("Test");
  expect(body.libraryId).toBeUndefined();
  expect(recognize).toHaveBeenCalledTimes(1);
  expect(mocks.reserveFree).toHaveBeenCalledTimes(1);
});

it.each([
  { pro: false, requested: true, saves: 0 },
  { pro: true, requested: false, saves: 0 },
  { pro: true, requested: true, saves: 1 },
])("keeps Library opt-in and returns the result even on save failure %j", async ({ pro, requested, saves }) => {
  mocks.pro = pro;
  mocks.signedIn = true;
  const save = vi.spyOn(library, "saveTranscript").mockRejectedValueOnce(new Error("storage busy"));
  const recognize = vi.spyOn(router, "routeAsr").mockResolvedValueOnce({
    durationSec: 30, transcript: "Hello", segments: [], engine: "fun-asr", timing: "unavailable", fallback: false,
  });
  const res = await submit({ saveToLibrary: requested });
  const body = await res.json() as { transcript?: string; libraryId?: string | null };
  expect(res.status).toBe(200);
  expect(body.transcript).toBe("Hello");
  expect(body.libraryId).toBe(saves ? null : undefined);
  expect(save).toHaveBeenCalledTimes(saves);
  expect(recognize).toHaveBeenCalledTimes(1);
  expect(mocks.reserveCredits).not.toHaveBeenCalled();
});
