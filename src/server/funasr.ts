import type { ReportStage } from "@/lib/job-progress";
import type { AppEnv } from "./env";
import type { Segment } from "./srt";

// Aliyun DashScope Fun-ASR — async "recording file recognition":
//   1. POST .../api/v1/services/audio/asr/transcription  (X-DashScope-Async: enable) → task_id
//   2. GET  .../api/v1/tasks/{task_id}  → poll until SUCCEEDED/FAILED
//   3. fetch the returned transcription_url → JSON with full text + sentence timestamps
//
// ⚠️ Response field names below follow DashScope's documented transcription JSON.
// Verify against a REAL call before launch (handoff_dev Gate 5: confirm in CF
// Realtime Logs that a real FunASR call succeeded — not just HTTP 200).

export type TranscribeResult = {
  transcript: string;
  language?: string;
  segments: Segment[];
  durationSec: number;
};

export class TranscribeError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly reason: string = "transcription_rejected",
    readonly phase: "configuration" | "submit" | "poll" | "result" = "result",
    readonly upstreamStatus?: number,
    readonly providerCode?: string,
    readonly providerHint?: string,
  ) {
    super(message);
  }
}

export function pollDelay(elapsedMs: number) {
  return elapsedMs < 8000 ? 1200 : elapsedMs < 24000 ? 2000 : 3500;
}

export type ProviderTiming = { queueMs?: number; executionMs?: number; polls?: number };
function span(start?: string, end?: string) {
  if (typeof start !== "string" || typeof end !== "string") return undefined;
  const ms = Date.parse(end.replace(" ", "T")) - Date.parse(start.replace(" ", "T"));
  return Number.isFinite(ms) && ms >= 0 && ms < 86_400_000 ? ms : undefined;
}
const POLL_TIMEOUT_MS = 90_000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type ProviderTaskOutput = {
  task_status?: string;
  submit_time?: string;
  scheduled_time?: string;
  end_time?: string;
  code?: string;
  message?: unknown;
  results?: Array<{
    transcription_url?: string;
    subtask_status?: string;
    code?: string;
    message?: unknown;
  }>;
};

function safeProviderCode(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const code = value.trim();
  return code.length > 0 && code.length <= 80 && /^[a-z0-9._-]+$/i.test(code)
    ? code
    : undefined;
}

function safeProviderHint(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  // Classify the provider's free-form diagnostic without retaining any of its
  // text. It can echo signed file URLs or other user-controlled material.
  const message = value.toLowerCase();
  if (/\b(model|fun-asr|asr model)\b/.test(message)) return "model";
  if (/file_urls?|audio url|media url/.test(message)) return "media_url";
  if (/\b(parameters?|payload|input)\b/.test(message)) return "request_shape";
  if (/workspace|region|endpoint/.test(message)) return "workspace_or_endpoint";
  if (/quota|billing|balance|credit/.test(message)) return "billing_or_quota";
  return "other";
}

function providerTaskError(output: ProviderTaskOutput): TranscribeError {
  const failedResult = output.results?.find((result) => result.subtask_status === "FAILED");
  const providerCode = safeProviderCode(failedResult?.code ?? output.code);
  const providerHint = safeProviderHint(failedResult?.message ?? output.message);
  const normalized = providerCode?.toLowerCase() ?? "";

  if (normalized === "asr_response_have_no_words") {
    return new TranscribeError(
      "No spoken words were recognized. Listen for clear speech in the original recording. Music and on-screen text alone cannot produce a transcript.",
      422,
      "empty_transcript",
      "poll",
      undefined,
      providerCode,
      providerHint,
    );
  }
  if (normalized.includes("downloadfailed") || normalized.includes("file_download_failed")) {
    return new TranscribeError(
      "The transcription service could not fetch this media. Retry the link, or upload an audio file instead.",
      503,
      "provider_download_failed",
      "poll",
      undefined,
      providerCode,
      providerHint,
    );
  }
  if (
    normalized.includes("no_valid_audio") ||
    normalized.includes("invalid_audio") ||
    normalized.includes("invalidfile") ||
    normalized.includes("unsupported_format")
  ) {
    return new TranscribeError(
      "No recognizable speech was found. Check that the file plays correctly and contains clear speech.",
      422,
      "invalid_audio",
      "poll",
      undefined,
      providerCode,
      providerHint,
    );
  }
  return new TranscribeError(
    "The service could not process this audio. Try a different audio file; contact support if it repeats.",
    422,
    "provider_task_failed",
    "poll",
    undefined,
    providerCode,
    providerHint,
  );
}

// Only our own classifications escape this adapter; upstream messages may contain
// signed media URLs or other customer data. Never retry a billable submission.
async function providerFetch(url: string, phase: "submit" | "poll" | "result", init?: RequestInit): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, signal: AbortSignal.timeout(15_000) });
  } catch (error) {
    const timeout = error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name);
    throw new TranscribeError(
      timeout ? "The transcription service took too long. Please try again later." : "Could not reach the transcription service. Please try again later.",
      timeout ? 504 : 503, timeout ? "request_timeout" : "network_error", phase,
    );
  }
  if (!res.ok) {
    // DashScope may return a useful machine-readable error code (for example,
    // ModelNotFound) alongside a message containing customer media URLs. Keep
    // only the bounded code; never log or surface the provider's raw message.
    const errorBody = (await res.json().catch(() => null)) as {
      code?: unknown;
      message?: unknown;
      error?: { code?: unknown };
    } | null;
    const providerCode = safeProviderCode(errorBody?.code ?? errorBody?.error?.code);
    const providerHint = safeProviderHint(errorBody?.message);
    const reason = res.status === 401 || res.status === 403 ? "provider_auth_error"
      : res.status === 429 ? "provider_rate_limited"
      : res.status >= 500 ? "provider_unavailable" : "provider_http_rejected";
    throw new TranscribeError("The transcription service is temporarily unavailable. Please try again later; if this continues, contact support.", 503, reason, phase, res.status, providerCode, providerHint);
  }
  return res;
}

async function submitTask(env: AppEnv, mediaUrl: string): Promise<string> {
  const res = await providerFetch(
    `${env.FUNASR_BASE_URL}/api/v1/services/audio/asr/transcription`,
    "submit",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.ALIYUN_ASR_API_KEY}`,
        "Content-Type": "application/json",
        "X-DashScope-Async": "enable",
      },
      body: JSON.stringify({
        model: env.FUNASR_MODEL,
        input: { file_urls: [mediaUrl] },
        // Required by workspace-specific Model Studio endpoints and accepted by
        // the legacy international endpoint.
        parameters: {},
      }),
    },
  );
  const body = (await res.json().catch(() => null)) as {
    output?: { task_id?: string; task_status?: string };
    message?: string;
  } | null;
  if (typeof body?.output?.task_id !== "string" || !body.output.task_id.trim()) {
    throw new TranscribeError(
      "The transcription service returned an invalid response. Please try again later.",
      503, "invalid_response", "submit",
    );
  }
  return body.output.task_id;
}

async function pollTask(env: AppEnv, taskId: string, report?: ReportStage, timing?: ProviderTiming): Promise<string> {
  const start = Date.now();
  let previous = "";
  const deadline = Date.now() + POLL_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const res = await providerFetch(`${env.FUNASR_BASE_URL}/api/v1/tasks/${encodeURIComponent(taskId)}`, "poll", {
      headers: { Authorization: `Bearer ${env.ALIYUN_ASR_API_KEY}` },
    });
    const body = (await res.json().catch(() => null)) as { output?: ProviderTaskOutput } | null;
    const status = body?.output?.task_status;
    if (timing) timing.polls = (timing.polls ?? 0) + 1;
    if (status !== previous && (status === "PENDING" || status === "RUNNING")) {
      report?.(status === "PENDING" ? "queued" : "recognizing");
      previous = status;
    }

    if (status === "SUCCEEDED") {
      if (body?.output?.results?.[0]?.subtask_status === "FAILED") {
        throw providerTaskError(body.output);
      }
      const url = body?.output?.results?.[0]?.transcription_url;
      if (typeof url !== "string" || !url.trim()) throw new TranscribeError("Transcription finished but returned no result. Please try again later.", 503, "missing_result_url", "poll");
      if (timing && body?.output) {
        timing.queueMs = span(body.output.submit_time, body.output.scheduled_time);
        timing.executionMs = span(body.output.scheduled_time, body.output.end_time);
      }
      report?.("preparing");
      return url;
    }
    if (status === "FAILED") {
      throw providerTaskError(body?.output ?? {});
    }
    if (status !== "PENDING" && status !== "RUNNING") {
      throw new TranscribeError("The transcription service returned an invalid response. Please try again later.", 503, "invalid_response", "poll");
    }
    await sleep(pollDelay(Date.now() - start));
  }
  throw new TranscribeError("Transcription timed out. Please try a shorter video.", 504, "poll_timeout", "poll");
}

async function fetchTranscript(url: string): Promise<TranscribeResult> {
  const res = await providerFetch(url, "result");

  const data = (await res.json().catch(() => null)) as {
    transcripts?: Array<{
      text?: string;
      content_duration_in_milliseconds?: number;
      sentences?: Array<{ begin_time?: number; end_time?: number; text?: string }>;
    }>;
    properties?: { language?: string };
  } | null;

  const t = data?.transcripts?.[0];
  if (!t || typeof t.text !== "string") {
    throw new TranscribeError("The transcription result could not be read. Please try again later.", 503, "invalid_response", "result");
  }
  if (!t.text.trim()) throw new TranscribeError("No transcript was returned. Try audio with clear, audible speech.", 422, "empty_transcript", "result");

  const segments: Segment[] = (t.sentences ?? [])
    .filter((s) => typeof s.text === "string")
    .map((s) => ({
      start: (s.begin_time ?? 0) / 1000,
      end: (s.end_time ?? 0) / 1000,
      text: (s.text ?? "").trim(),
    }));

  const lastSegmentEnd = segments.reduce(
    (maximum, segment) => Math.max(maximum, segment.end),
    0,
  );
  const reportedDuration = (t.content_duration_in_milliseconds ?? 0) / 1000;

  return {
    transcript: t.text.trim(),
    language: data?.properties?.language,
    segments,
    durationSec: Math.max(reportedDuration, lastSegmentEnd),
  };
}

export async function transcribe(env: AppEnv, mediaUrl: string, report?: ReportStage, timing?: ProviderTiming): Promise<TranscribeResult> {
  if (!env.ALIYUN_ASR_API_KEY) {
    // Fail loud — never silently mock (see feedback_mock_fallback_silent_failure).
    throw new TranscribeError("Transcription is temporarily unavailable. Please contact support.", 503, "not_configured", "configuration");
  }
  const taskId = await submitTask(env, mediaUrl);
  const transcriptUrl = await pollTask(env, taskId, report, timing);
  return fetchTranscript(transcriptUrl);
}
