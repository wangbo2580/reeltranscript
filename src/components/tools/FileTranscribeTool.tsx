"use client";
import type { JobStage } from "@/lib/job-progress";
import { JobWait } from "../JobWait";
import { TranslationPanel } from "@/components/results/TranslationPanel";
import { TRANSLATION_LANGUAGES, type TranslatedSegment } from "@/lib/translation";
import { detectAudioKind } from "@/server/audio-validation";
import { balances, checkPrevious, submitMedia } from "@/lib/client-job";

import Link from "next/link";
import { useRef, useState } from "react";
import { failureCategory, trackEvent } from "@/lib/analytics";
import { PRICE, RESULT_DISCLAIMER } from "@/lib/site";
import { useAuth } from "@/lib/useAuth";
import { TranscriptBody, type TranscriptViewMode } from "@/components/results/TranscriptBody";
import { ToolBridge } from "@/components/tools/ToolBridge";

type TranscriptResult = {
  transcript: string;
  language?: string;
  timestamps?: Array<{ start: number; end: number; text: string }>;
  durationSec?: number;
  creditJobId?: string | null;
  chargedMinutes?: number;
};

type Status = "idle" | "reading" | "uploading" | "transcribing" | "error" | "done";

const ACCEPT = "audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,audio/aac,audio/ogg,.mp3,.m4a,.wav,.aac,.ogg";

// Read duration locally for instant UX (the server still enforces the real limit after ASR).
function readDuration(file: File): Promise<number> {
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
    el.src = URL.createObjectURL(file);
  });
}

export function FileTranscribeTool() {
  const [phase, setPhase] = useState<JobStage>("submitting");
  const [status, setStatus] = useState<Status>("idle");
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [remaining, left] = useState<number | null>(null);
  const [language, setLanguage] = useState("English");
  const [translated, showTranslation] = useState<TranslatedSegment[]>([]);
  const [busyTranslation, translating] = useState(false);
  const [notice, message] = useState("");
  const [result, setResult] = useState<TranscriptResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloadingSrt, setDownloadingSrt] = useState(false);
  const [downloadingVtt, setDownloadingVtt] = useState(false);
  const [viewMode, setViewMode] = useState<TranscriptViewMode>("plain");
  const fileRef = useRef<HTMLInputElement>(null);
  const auth = useAuth();

  const busy = status === "reading" || status === "uploading" || status === "transcribing";

  const [copyHelp, setCopyHelp] = useState(false);
  // A new upload gets a new storage key. Keep the old receipt while this
  // component is open so reselecting the same file cannot silently resubmit it.
  const pending = useRef(new Map<string, string>());

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || busy) return;
    e.target.value = "";
    const signature = JSON.stringify([file.name, file.size, file.lastModified]);
    const previous = pending.current.get(signature);
    setError("");
    setStatus("reading");
    if (previous) {
      const state = await checkPrevious(previous).catch(() => "unknown");
      if (state === "processing" || (state !== "failed" && !window.confirm(
        (state === "completed" ? "The previous job finished." : "The previous result is uncertain.") +
        " Check your downloads and balance first. Start another job that may use your allowance?"
      ))) {
        setError(state === "processing" ? "Still processing. No new upload sent." : "No new upload sent.");
        setStatus(result ? "done" : "error");
        return;
      }
    }
    const header = await file.slice(0, 16).arrayBuffer().catch(() => null);
    const kind = header && detectAudioKind(new Uint8Array(header));
    const ext = file.name.toLowerCase().match(/\.(mp3|m4a|aac|wav|ogg)$/)?.[1];
    if (!kind || (ext && ext !== kind) || file.size > 80 * 1024 * 1024) {
      setError(!file.size ? "That file is empty." : file.size > 80 * 1024 * 1024
        ? "File exceeds 80 MiB. Choose a shorter recording."
        : "Choose a valid MP3, M4A, WAV, AAC or OGG. Renaming a file does not convert it.");
      setStatus(result ? "done" : "error");
      return;
    }
    setCopyHelp(false);
    setCopied(false);
    setResult(null);
    setFileName(file.name);
    showTranslation([]);
    message("");
    left(null);

    const startedAt = performance.now();
    const durationSec = await readDuration(file);
    const eventContext = {
      platform: "upload",
      surface: "mp3_to_text",
      workflow_mode: "single",
    } as const;
    trackEvent("transcript_submit", { ...eventContext, outcome: "started" });

    try {
      // 1. Upload to R2 (we get back an opaque key; the file is deleted after transcription).
      setStatus("uploading");
      const form = new FormData();
      form.append("file", file);
      const up = await fetch("/api/upload", { method: "POST", body: form });
      if (!up.ok) {
        const body = (await up.json().catch(() => null)) as { error?: string } | null;
        const message = body?.error || "Upload failed. Please try a smaller or different file.";
        setStatus("error");
        setError(message);
        trackEvent("resolver_failed", {
          ...eventContext,
          outcome: "failed",
          failure_reason: failureCategory(message, up.status),
          http_status: up.status,
        });
        return;
      }
      const { fileKey } = (await up.json()) as { fileKey: string };
      trackEvent("resolver_succeeded", { ...eventContext, provider: "upload", outcome: "succeeded" });

      // 2. Transcribe by key — reuses the same ASR + limits as URL transcription.
      setPhase("submitting");
      setStatus("transcribing");
      trackEvent("transcription_started", { ...eventContext, provider: "upload", outcome: "started" });
      pending.current.set(signature, fileKey);
      const res = await submitMedia({ fileKey, durationSec, report: setPhase, workflowMode: "single" });

      if (res.ok || res.status === 429) pending.current.delete(signature);
      if (res.status === 429) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setStatus("error");
        setError(
          body?.error || "You've reached the current transcription allowance. Try again after it resets.",
        );
        trackEvent("transcription_failed", {
          ...eventContext,
          provider: "upload",
          outcome: "failed",
          failure_reason: "rate_limit",
          http_status: res.status,
        });
        return;
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string; reason?: string } | null;
        if (body?.reason !== "pending" && body?.reason !== "already_submitted" && (res.status < 500 || body?.reason))
          pending.current.delete(signature);
        const message = body?.error || "Transcription failed. Please try another file.";
        setStatus("error");
        setError(message);
        trackEvent("transcription_failed", {
          ...eventContext,
          provider: "upload",
          outcome: "failed",
          failure_reason: failureCategory(message, res.status),
          http_status: res.status,
        });
        return;
      }

      const data = (await res.json()) as TranscriptResult;
      if (!data?.transcript?.trim()) throw new Error("Empty transcript");
      setResult(data);
      void balances()
        .then((b) => left(b.credits?.availableMinutes ?? 0))
        .catch(() => {});
      setViewMode("plain");
      setStatus("done");
      trackEvent("transcription_completed", {
        ...eventContext,
        provider: "upload",
        outcome: "succeeded",
        elapsed_ms: Math.round(performance.now() - startedAt),
        duration_sec: data.durationSec,
      });
    } catch {
      setStatus("error");
      const message = "Couldn't reach the transcription service. Please try again in a moment.";
      setError(message);
      trackEvent("transcription_failed", {
        ...eventContext,
        provider: "upload",
        outcome: "failed",
        failure_reason: failureCategory(message),
      });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function handleCopy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.transcript);
      setCopyHelp(false);
      setCopied(true);
      trackEvent("result_copy", {
        platform: "upload",
        surface: "mp3_to_text",
        workflow_mode: "single",
        result_type: "transcript",
        outcome: "succeeded",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyHelp(true);
    }
  }

  function handleDownloadTxt() {
    if (!result) return;
    const blob = new Blob([result.transcript], { type: "text/plain;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = "transcript.txt";
    a.click();
    URL.revokeObjectURL(href);
    trackEvent("result_download", {
      platform: "upload",
      surface: "mp3_to_text",
      workflow_mode: "single",
      format: "txt",
      outcome: "succeeded",
    });
  }

  async function translateFile() {
    if (!result?.timestamps?.length || busyTranslation) return;
    translating(true);
    message("");
    try {
      const r = await fetch("/api/translate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          segments: result.timestamps,
          targetLanguage: language,
          creditJobId: result.creditJobId,
        }),
      });
      const body = (await r.json()) as { translatedSegments?: TranslatedSegment[]; error?: string };
      if (!r.ok || !body.translatedSegments?.length)
        throw new Error(body.error || "Translation unavailable.");
      showTranslation(body.translatedSegments);
      trackEvent("translation_completed", { surface: "upload", target_language: language });
    } catch (e) {
      message(e instanceof Error ? e.message : "Translation unavailable.");
    } finally {
      translating(false);
    }
  }
  async function handleDownloadSubtitles(format: "srt" | "vtt") {
    if (!result?.timestamps?.length) return;
    if (format === "srt") setDownloadingSrt(true);
    else setDownloadingVtt(true);
    try {
      const response = await fetch(`/api/export/${format}`, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          timestamps: result.timestamps,
          filename: "transcript",
          creditJobId: result.creditJobId,
        }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error || `${format.toUpperCase()} export failed.`);
      }
      const blob = await response.blob();
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = `transcript.${format}`;
      a.click();
      URL.revokeObjectURL(href);
      trackEvent("result_download", {
        platform: "upload",
        surface: "mp3_to_text",
        workflow_mode: "single",
        format,
        outcome: "succeeded",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : `${format.toUpperCase()} export failed.`);
    } finally {
      if (format === "srt") setDownloadingSrt(false);
      else setDownloadingVtt(false);
    }
  }

  const statusLabel =
    status === "reading"
      ? "Reading file…"
      : status === "uploading"
        ? "Uploading…"
        : status === "transcribing"
          ? "Transcribing…"
          : "Upload audio file";

  return (
    <div className="relative z-10 w-full text-left">
      <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-irislight/35 bg-iris px-6 text-[15px] font-semibold text-white transition-colors hover:bg-irisdeep disabled:opacity-60 sm:w-auto"
        >
          {statusLabel}
        </button>
        {busy && <JobWait file stage={status === "reading" ? "checking" : status === "uploading" ? "uploading" : phase} label={status === "reading" ? statusLabel : undefined} />}
        {status === "done" && <p role="status" className="mt-3 text-irislight">Transcript ready below</p>}
        <input
          ref={fileRef}
          type="file"
          accept={ACCEPT}
          onChange={onFile}
          disabled={busy}
          className="hidden"
        />
        <p className="mt-3 text-[13px] text-muted">
          {fileName ? `Selected: ${fileName}` : "MP3, M4A, WAV, AAC, OGG · up to 5 min free"}{" "}
          <Link href="/tools/audio-extractor" className="font-semibold text-irislight hover:underline">
            Video file? Extract the audio first →
          </Link>
        </p>
      </div>

      {error && (
        <p className="mt-3 text-sm text-red-400" role="alert">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-4 rounded-xl border border-line bg-surface p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.07em] text-irislight">
              Transcript{result.language ? ` · ${result.language}` : ""}
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-iris hover:text-body"
              >
                {copied ? "Copied ✓" : "Copy"}
              </button>
              <button
                type="button"
                onClick={handleDownloadTxt}
                className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-iris hover:text-body"
              >
                Download .txt
              </button>
              {(auth.plan === "pro" || Boolean(result.creditJobId) || !!remaining) &&
              result.timestamps?.length ? (
                <>
                  <button
                    type="button"
                    disabled={downloadingSrt}
                    onClick={() => handleDownloadSubtitles("srt")}
                    className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight transition-colors hover:bg-iris/[0.08] disabled:opacity-60"
                  >
                    {downloadingSrt ? "Preparing…" : "Download .srt"}
                  </button>
                  <button
                    type="button"
                    disabled={downloadingVtt}
                    onClick={() => handleDownloadSubtitles("vtt")}
                    className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight transition-colors hover:bg-iris/[0.08] disabled:opacity-60"
                  >
                    {downloadingVtt ? "Preparing…" : "Download .vtt"}
                  </button>
                </>
              ) : null}
            </div>
          </div>
          {copyHelp && (
            <div className="my-3">
              <p role="status">Clipboard unavailable. Select the text below or download TXT.</p>
              <textarea aria-label="Transcript for manual copy" readOnly value={result.transcript}
                onFocus={event => event.currentTarget.select()} className="mt-2 w-full rounded bg-canvas p-3 text-body" />
            </div>
          )}
          <TranscriptBody
            creditJobId={result.creditJobId}
            onRevision={(transcript, timestamps) => {
              setResult({ ...result, transcript, timestamps });
              showTranslation([]);
            }}
            transcript={result.transcript}
            segments={result.timestamps}
            idPrefix="mp3"
            mode={viewMode}
            onModeChange={setViewMode}
          />

          {!!result.chargedMinutes && (
            <p className="mt-3 text-sm text-body">
              Used {result.chargedMinutes} pack minutes. {remaining !== null && `${remaining} left.`}
            </p>
          )}
          {!!result.timestamps?.length && (auth.plan === "pro" || result.creditJobId) && (
            <div className="mt-4 space-y-3">
              {translated.length ? (
                <TranslationPanel
                  initialSegments={translated}
                  targetLanguage={language}
                  analyticsProps={{ surface: "upload" }}
                />
              ) : (
                <div className="flex flex-wrap gap-3">
                  <select
                    disabled={busyTranslation}
                    aria-label="Translate audio transcript to"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="min-h-11 rounded-lg bg-canvas px-3 text-body"
                  >
                    {TRANSLATION_LANGUAGES.map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                  <button
                    className="min-h-11 rounded-lg bg-iris px-4 text-white"
                    disabled={busyTranslation}
                    onClick={translateFile}
                  >
                    {busyTranslation ? "Translating…" : "Translate this file"}
                  </button>
                </div>
              )}
              <p role="status" className="text-sm text-muted">
                {notice || "Download your work before leaving. Audio files are temporary."}
              </p>
            </div>
          )}
          {auth.plan !== "pro" && !result.creditJobId && !remaining && (
            <div className="mt-4 flex flex-col gap-3 rounded-xl border border-iris/30 bg-overlay p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] leading-[1.6] text-body">
                Need 60-min files, timestamped .srt/.vtt subtitles, and up to 900 minutes/month? Go Pro.
              </p>
              <Link
                href="/#pricing"
                onClick={() => {
                  trackEvent("bridge_click", { from: "mp3-to-text", to: "/#pricing" });
                  trackEvent("upgrade_cta_click", { location: "mp3_to_text_gate" });
                }}
                className="inline-flex min-h-10 flex-shrink-0 items-center justify-center rounded-lg border border-irislight/35 bg-iris px-4 text-[13px] font-semibold text-white transition-colors hover:bg-irisdeep"
              >
                Get Pro — {PRICE.proMonthlyPerMo} →
              </Link>
            </div>
          )}

          <ToolBridge
            line="Have the SRT? Convert it to VTT, plain text, Word, or PDF with the free subtitle converter."
            ctaLabel="Open Subtitle Converter"
            ctaHref="/tools/subtitle-converter"
            from="mp3-to-text"
          />

          <p className="mt-4 border-t border-linesub pt-3 text-[11px] text-muted">⚠️ {RESULT_DISCLAIMER}</p>
        </div>
      )}
    </div>
  );
}
