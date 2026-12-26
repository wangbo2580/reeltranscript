import type { ReportStage } from "@/lib/job-progress";
import { submitMedia } from "@/lib/client-job";
// Shared client flow for local-file transcription: upload to /api/upload
// (temporary R2 storage), then transcribe via /api/transcribe with the same
// ASR, quota, and /api/export/* endpoints used by URL transcription.
import { trackEvent } from "@/lib/analytics";
export type UploadedTranscript = {
  transcript: string;
  language?: string;
  timestamps?: Array<{ start: number; end: number; text: string }>;
  durationSec?: number;
  creditJobId?: string | null;
};

// Read duration locally for instant UX (the server still enforces the real
// limit after ASR). Returns 0 when metadata is unavailable.
export function readAudioDuration(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const el = document.createElement("audio");
    el.preload = "metadata";
    el.onloadedmetadata = () => {
      URL.revokeObjectURL(el.src);
      resolve(Number.isFinite(el.duration) ? el.duration : 0);
    };
    el.onerror = () => {
      URL.revokeObjectURL(el.src);
      resolve(0);
    };
    el.src = URL.createObjectURL(blob);
  });
}

async function errorMessage(response: Response, fallback: string): Promise<string> {
  const body = (await response.json().catch(() => null)) as { error?: string } | null;
  return body?.error || fallback;
}

export async function uploadAndTranscribe(
  blob: Blob,
  filename: string,
  options: { durationSec?: number; surface?: string; subtitles?: boolean; report?: ReportStage } = {},
): Promise<UploadedTranscript> {
  const surface = options.surface ?? "upload_tool";
  trackEvent("transcript_submit", {
    platform: "upload",
    surface,
    workflow_mode: "single",
    outcome: "started",
  });
  const form = new FormData();
  form.append("file", blob, filename);
  const up = await fetch("/api/upload", { method: "POST", body: form });
  if (!up.ok) {
    // Failure path: record the failure with a bounded reason, never a success.
    trackEvent("transcription_failed", {
      platform: "upload",
      surface,
      workflow_mode: "single",
      outcome: "failed",
      failure_reason: "upload_failed",
      http_status: up.status,
    });
    throw new Error(await errorMessage(up, "Upload failed. Please try a smaller or different file."));
  }
  const uploadBody = (await up.json().catch(() => null)) as { fileKey?: string } | null;
  if (!uploadBody?.fileKey) {
    trackEvent("transcription_failed", {
      platform: "upload",
      surface,
      workflow_mode: "single",
      outcome: "failed",
      failure_reason: "upload_response_invalid",
    });
    throw new Error("Upload failed. Please try a smaller or different file.");
  }
  const { fileKey } = uploadBody;

  const durationSec =
    typeof options.durationSec === "number" && options.durationSec > 0
      ? Math.round(options.durationSec)
      : undefined;
  const res = await submitMedia({ fileKey, durationSec, report: options.report, workflowMode: "single", subtitles: options.subtitles });
  if (!res.ok) {
    trackEvent("transcription_failed", {
      platform: "upload",
      surface,
      workflow_mode: "single",
      outcome: "failed",
      http_status: res.status,
    });
    throw new Error(await errorMessage(res, "Transcription failed. Please try another file."));
  }
  const result = (await res.json().catch(() => null)) as UploadedTranscript | null;
  if (!result?.transcript?.trim()) {
    trackEvent("transcription_failed", {
      platform: "upload",
      surface,
      workflow_mode: "single",
      outcome: "failed",
      failure_reason: "invalid_response",
    });
    throw new Error("Transcription failed. Please try another file.");
  }
  trackEvent("transcription_completed", {
    platform: "upload",
    surface,
    workflow_mode: "single",
    outcome: "succeeded",
    duration_sec: result.durationSec,
  });
  return result;
}

// Download a gated timestamped subtitle export from /api/export/srt or /api/export/vtt.
export async function downloadSubtitleExport(
  format: "srt" | "vtt",
  result: UploadedTranscript,
  filename = "transcript",
  options: { surface?: string } = {},
): Promise<void> {
  if (!result.timestamps?.length) {
    throw new Error("No timestamps were returned for this transcript.");
  }
  const surface = options.surface ?? "upload_tool";
  // The export must succeed before any success event fires: a 402 paywall
  // answer or a network failure here is a failed download, never a success.
  const response = await fetch(`/api/export/${format}`, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      timestamps: result.timestamps,
      filename,
      creditJobId: result.creditJobId,
    }),
  });
  if (!response.ok) {
    trackEvent("export_failed", {
      platform: "upload",
      surface,
      workflow_mode: "single",
      format,
      outcome: "failed",
      http_status: response.status,
    });
    throw new Error(await errorMessage(response, `${format.toUpperCase()} export failed.`));
  }
  const blob = await response.blob();
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = `${filename}.${format}`;
  a.click();
  URL.revokeObjectURL(href);
  // Fired only after the subtitle file is fully retrieved and handed to the
  // browser, so the download count never includes failed exports.
  trackEvent("result_download", {
    platform: "upload",
    surface,
    workflow_mode: "single",
    format,
    result_type: "transcript",
    outcome: "succeeded",
  });
}
