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
  ) {
    super(message);
  }
}

const POLL_INTERVAL_MS = 2000;
const POLL_TIMEOUT_MS = 90_000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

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
    const reason = res.status === 401 || res.status === 403 ? "provider_auth_error"
      : res.status === 429 ? "provider_rate_limited"
      : res.status >= 500 ? "provider_unavailable" : "provider_http_rejected";
    throw new TranscribeError("The transcription service is temporarily unavailable. Please try again later; if this continues, contact support.", 503, reason, phase, res.status);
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

async function pollTask(env: AppEnv, taskId: string): Promise<string> {
  const deadline = Date.now() + POLL_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const res = await providerFetch(`${env.FUNASR_BASE_URL}/api/v1/tasks/${encodeURIComponent(taskId)}`, "poll", {
      headers: { Authorization: `Bearer ${env.ALIYUN_ASR_API_KEY}` },
    });
    const body = (await res.json().catch(() => null)) as {
      output?: {
        task_status?: string;
        results?: Array<{ transcription_url?: string; subtask_status?: string }>;
      };
    } | null;
    const status = body?.output?.task_status;

    if (status === "SUCCEEDED") {
      if (body?.output?.results?.[0]?.subtask_status === "FAILED") {
        throw new TranscribeError("The service could not process this audio. Try a different video or an audio upload; contact support if it repeats.", 422, "provider_task_failed", "poll");
      }
      const url = body?.output?.results?.[0]?.transcription_url;
      if (typeof url !== "string" || !url.trim()) throw new TranscribeError("Transcription finished but returned no result. Please try again later.", 503, "missing_result_url", "poll");
      return url;
    }
    if (status === "FAILED") {
      throw new TranscribeError("The service could not process this audio. Try a different video or an audio upload; contact support if it repeats.", 422, "provider_task_failed", "poll");
    }
    if (status !== "PENDING" && status !== "RUNNING") {
      throw new TranscribeError("The transcription service returned an invalid response. Please try again later.", 503, "invalid_response", "poll");
    }
    await sleep(POLL_INTERVAL_MS);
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

export async function transcribe(env: AppEnv, mediaUrl: string): Promise<TranscribeResult> {
  if (!env.ALIYUN_ASR_API_KEY) {
    // Fail loud — never silently mock (see feedback_mock_fallback_silent_failure).
    throw new TranscribeError("Transcription is temporarily unavailable. Please contact support.", 503, "not_configured", "configuration");
  }
  const taskId = await submitTask(env, mediaUrl);
  const transcriptUrl = await pollTask(env, taskId);
  return fetchTranscript(transcriptUrl);
}
