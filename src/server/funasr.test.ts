import { afterEach, describe, expect, it, vi } from "vitest";
import { transcribe } from "./funasr";
import type { AppEnv } from "./env";

const env = { ALIYUN_ASR_API_KEY: "secret", FUNASR_BASE_URL: "https://provider.example", FUNASR_MODEL: "test" } as AppEnv;
const response = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
function mockFlow(result: unknown) {
  return vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(response({ output: { task_id: "task" } }))
    .mockResolvedValueOnce(response({ output: { task_status: "SUCCEEDED", results: [{ transcription_url: "https://provider.example/result" }] } }))
    .mockResolvedValueOnce(response(result)));
}
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("ASR failure diagnostics (mocked, no paid calls)", () => {
  it.each([[401, "provider_auth_error"], [403, "provider_auth_error"], [429, "provider_rate_limited"], [500, "provider_unavailable"], [400, "provider_http_rejected"]])("classifies HTTP %s without exposing raw data", async (status, reason) => {
    const fetcher = vi.fn().mockResolvedValue(response({ message: "secret https://customer.example/private" }, Number(status)));
    vi.stubGlobal("fetch", fetcher);
    const error = await transcribe(env, "https://customer.example/private").catch(e => e);
    expect(error).toMatchObject({ reason, phase: "submit", upstreamStatus: status, status: 503 });
    expect(error.message).not.toMatch(/secret|customer/);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("records only a bounded provider code from an HTTP error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response({
      code: "ModelNotFound",
      message: "secret https://customer.example/private",
    }, 404)));
    const error = await transcribe(env, "https://customer.example/private").catch(e => e);
    expect(error).toMatchObject({
      reason: "provider_http_rejected", phase: "submit", upstreamStatus: 404,
      providerCode: "ModelNotFound", providerHint: "other",
    });
    expect(error.message).not.toMatch(/secret|customer/);
  });
  it("drops unsafe provider codes from HTTP errors", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response({
      code: "secret https://customer.example/private",
    }, 404)));
    const error = await transcribe(env, "private").catch(e => e);
    expect(error).toMatchObject({ providerCode: undefined });
  });
  it.each([
    ["The model is not available", "model"],
    ["The file_urls parameter is invalid", "media_url"],
    ["The workspace was not found", "workspace_or_endpoint"],
  ])("classifies a provider message without storing its contents", async (message, hint) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response({
      code: "InvalidParameter", message: `${message}: https://customer.example/private`,
    }, 404)));
    const error = await transcribe(env, "private").catch(e => e);
    expect(error).toMatchObject({ providerHint: hint });
    expect(JSON.stringify(error)).not.toMatch(/customer|private/);
  });
  it("classifies network failures safely", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("secret URL")));
    await expect(transcribe(env, "private")).rejects.toMatchObject({ reason: "network_error", phase: "submit" });
  });
  it("classifies request timeouts", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("private", "TimeoutError")));
    await expect(transcribe(env, "private")).rejects.toMatchObject({ reason: "request_timeout", status: 504 });
  });
  it("fails immediately on polling HTTP errors", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(response({ output: { task_id: "task" } })).mockResolvedValueOnce(response({}, 429));
    vi.stubGlobal("fetch", fetcher);
    await expect(transcribe(env, "private")).rejects.toMatchObject({ reason: "provider_rate_limited", phase: "poll" });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it.each([
    [{ task_status: "FAILED" }, "provider_task_failed"],
    [{ task_status: "SUCCEEDED", results: [{ subtask_status: "FAILED" }] }, "provider_task_failed"],
    [{ task_status: "SUCCEEDED" }, "missing_result_url"],
    [{}, "invalid_response"],
  ])("classifies task responses", async (output, reason) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(response({ output: { task_id: "task" } })).mockResolvedValueOnce(response({ output })));
    await expect(transcribe(env, "private")).rejects.toMatchObject({ reason, phase: "poll" });
  });
  it.each([
    [
      { task_status: "SUCCEEDED", results: [{ subtask_status: "FAILED", code: "InvalidFile.DownloadFailed" }] },
      { reason: "provider_download_failed", status: 503, providerCode: "InvalidFile.DownloadFailed" },
    ],
    [
      { task_status: "FAILED", code: "NO_VALID_AUDIO_ERROR" },
      { reason: "invalid_audio", status: 422, providerCode: "NO_VALID_AUDIO_ERROR" },
    ],
  ])("turns safe provider task codes into actionable failures", async (output, expected) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(response({ output: { task_id: "task" } })).mockResolvedValueOnce(response({ output })));
    await expect(transcribe(env, "private")).rejects.toMatchObject({ ...expected, phase: "poll" });
  });
  it("describes a media download failure without assuming an uploaded file", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(response({ output: { task_id: "task" } }))
      .mockResolvedValueOnce(response({ output: { task_status: "FAILED", code: "InvalidFile.DownloadFailed" } })));
    const error = await transcribe(env, "https://customer.example/video").catch(e => e);
    expect(error.message).toContain("this media");
    expect(error.message).not.toContain("uploaded audio");
    expect(error.message).not.toContain("customer.example");
  });
  it("classifies a task diagnostic without retaining the provider's media URL", async () => {
    const output = {
      task_status: "SUCCEEDED",
      results: [{
        subtask_status: "FAILED",
        code: "InvalidFile.DownloadFailed",
        message: "Cannot fetch media URL https://customer.example/private?token=secret",
      }],
    };
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(response({ output: { task_id: "task" } }))
      .mockResolvedValueOnce(response({ output })));
    const error = await transcribe(env, "private").catch(e => e);
    expect(error).toMatchObject({ reason: "provider_download_failed", providerHint: "media_url" });
    expect(JSON.stringify(error)).not.toMatch(/customer|private|token|secret/);
  });
  it.each([
    { task_status: "FAILED", code: "ASR_RESPONSE_HAVE_NO_WORDS" },
    { task_status: "SUCCEEDED", results: [{ subtask_status: "FAILED", code: "ASR_RESPONSE_HAVE_NO_WORDS", message: "private media URL" }] },
  ])("reports missing speech without resubmitting or exposing upstream text", async output => {
    const fetcher = vi.fn().mockResolvedValueOnce(response({ output: { task_id: "task" } })).mockResolvedValueOnce(response({ output }));
    vi.stubGlobal("fetch", fetcher);
    const error = await transcribe(env, "private").catch(e => e);
    expect(error).toMatchObject({ status: 422, reason: "empty_transcript", phase: "poll" });
    expect(error.message).toContain("No spoken words");
    expect(error.message).not.toMatch(/private|ASR_RESPONSE/);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("never exposes an unsafe provider task code", async () => {
    const output = { task_status: "FAILED", code: "secret https://customer.example/private" };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(response({ output: { task_id: "task" } })).mockResolvedValueOnce(response({ output })));
    const error = await transcribe(env, "private").catch(e => e);
    expect(error).toMatchObject({ reason: "provider_task_failed", providerCode: undefined });
    expect(error.message).not.toMatch(/secret|customer/);
  });
  it("rejects malformed submission JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("not json")));
    await expect(transcribe(env, "private")).rejects.toMatchObject({ reason: "invalid_response", phase: "submit" });
  });
  it("does not count whitespace as a successful transcript", async () => {
    mockFlow({ transcripts: [{ text: "  \n " }] });
    await expect(transcribe(env, "private")).rejects.toMatchObject({ reason: "empty_transcript", status: 422 });
  });
  it("distinguishes malformed results from empty speech", async () => {
    mockFlow({});
    await expect(transcribe(env, "private")).rejects.toMatchObject({ reason: "invalid_response", phase: "result" });
  });
  it("preserves success and duration contracts", async () => {
    mockFlow({ transcripts: [{ text: " Hello ", content_duration_in_milliseconds: 1000, sentences: [{ begin_time: 0, end_time: 2000, text: "Hello" }] }], properties: { language: "en" } });
    await expect(transcribe(env, "private")).resolves.toEqual({ transcript: "Hello", language: "en", durationSec: 2, segments: [{ start: 0, end: 2, text: "Hello" }] });
  });
  it("bounds pending polling without resubmitting", async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn().mockResolvedValueOnce(response({ output: { task_id: "task" } })).mockImplementation(() => Promise.resolve(response({ output: { task_status: "RUNNING" } })));
    vi.stubGlobal("fetch", fetcher);
    const assertion = expect(transcribe(env, "private")).rejects.toMatchObject({ reason: "poll_timeout", status: 504 });
    await vi.runAllTimersAsync();
    await assertion;
    expect(fetcher.mock.calls.filter(call => call[1]?.method === "POST")).toHaveLength(1);
  });
});

it("emits only confirmed provider states and records separate scheduling times", async () => {
  vi.useFakeTimers();
  const fetcher = vi.fn()
    .mockResolvedValueOnce(response({ output: { task_id: "one" } }))
    .mockResolvedValueOnce(response({ output: { task_status: "PENDING" } }))
    .mockResolvedValueOnce(response({ output: { task_status: "RUNNING" } }))
    .mockResolvedValueOnce(response({ output: {
      task_status: "SUCCEEDED",
      submit_time: "2026-12-26 10:00:00.100", scheduled_time: "2026-12-26 10:00:00.600",
      end_time: "2026-12-26 10:00:01.700", results: [{ transcription_url: "https://provider.example/result" }],
    } }))
    .mockResolvedValueOnce(response({ transcripts: [{ text: "Hello", content_duration_in_milliseconds: 1300 }] }));
  vi.stubGlobal("fetch", fetcher);
  const phases: string[] = [];
  const timing = {};
  const job = transcribe(env, "https://example.org/clip", state => phases.push(state), timing);
  await vi.runAllTimersAsync();
  expect((await job).transcript).toBe("Hello");
  expect(phases).toEqual(["queued", "recognizing", "preparing"]);
  expect(timing).toEqual({ polls: 3, queueMs: 500, executionMs: 1100 });
  expect(fetcher).toHaveBeenCalledTimes(5);
});
