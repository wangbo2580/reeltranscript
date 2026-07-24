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
  ) {
    super(message);
  }
}

const POLL_INTERVAL_MS = 2000;
const POLL_TIMEOUT_MS = 90_000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function submitTask(env: AppEnv, mediaUrl: string): Promise<string> {
  const res = await fetch(
    `${env.FUNASR_BASE_URL}/api/v1/services/audio/asr/transcription`,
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
  if (!res.ok || !body?.output?.task_id) {
    throw new TranscribeError(
      `Transcription service rejected the request${body?.message ? `: ${body.message}` : ""}.`,
      503,
    );
  }
  return body.output.task_id;
}

async function pollTask(env: AppEnv, taskId: string): Promise<string> {
  const deadline = Date.now() + POLL_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const res = await fetch(`${env.FUNASR_BASE_URL}/api/v1/tasks/${taskId}`, {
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
      const url = body?.output?.results?.[0]?.transcription_url;
      if (!url) throw new TranscribeError("Transcription finished but returned no result.", 503);
      return url;
    }
    if (status === "FAILED") {
      throw new TranscribeError("We couldn't transcribe this audio. Try another video.", 422);
    }
    await sleep(POLL_INTERVAL_MS);
  }
  throw new TranscribeError("Transcription timed out. Please try a shorter video.", 504);
}

async function fetchTranscript(url: string): Promise<TranscribeResult> {
  const res = await fetch(url);
  if (!res.ok) throw new TranscribeError("Could not read transcription result.", 503);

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
    throw new TranscribeError("Transcription returned an empty result.", 422);
  }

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
    throw new TranscribeError("Transcription is not configured on the server.", 503);
  }
  const taskId = await submitTask(env, mediaUrl);
  const transcriptUrl = await pollTask(env, taskId);
  return fetchTranscript(transcriptUrl);
}
