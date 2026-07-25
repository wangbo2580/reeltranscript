"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { failureCategory, trackEvent, trackReturningUse } from "@/lib/analytics";
import { RESULT_DISCLAIMER } from "@/lib/site";
import { loadHistory, addHistory, clearHistory, type HistoryItem } from "@/lib/history";
import { useAuth } from "@/lib/useAuth";
import { analyzeTranscript, detectPlatform, type ScriptAnalysis } from "@/lib/script-analysis";
import { ScriptAnalysisPanel } from "@/components/results/ScriptAnalysisPanel";
import { TranscriptBody, type TranscriptViewMode } from "@/components/results/TranscriptBody";
import { parseSocialUrl } from "@/lib/media-url";

type TranscriptResult = {
  transcript: string;
  language?: string;
  timestamps?: Array<{ start: number; end: number; text: string }>;
  durationSec?: number;
};

type Status = "idle" | "loading" | "error" | "done";

function downloadBlob(blob: Blob, filename: string) {
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(href);
}

type Props = {
  placeholder?: string;
  compact?: boolean;
  /** "script" puts the structure draft first and adds CSV/JSON export. */
  mode?: "transcript" | "script";
  /** Analytics location label; defaults from `compact`. */
  trackLocation?: string;
};

export function TranscribeTool({
  placeholder = "https://www.tiktok.com/@creator/video/...",
  compact = false,
  mode = "transcript",
  trackLocation,
}: Props) {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string>("");
  const [result, setResult] = useState<TranscriptResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const auth = useAuth();
  const [downloadingFormat, setDownloadingFormat] = useState<"srt" | "vtt" | null>(null);
  const [sourceUrl, setSourceUrl] = useState("");
  const [analysis, setAnalysis] = useState<ScriptAnalysis | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [viewMode, setViewMode] = useState<TranscriptViewMode>("plain");
  const [highlight, setHighlight] = useState<number | null>(null);

  const isExtractor = mode === "script";
  const track = trackLocation ?? (isExtractor ? "script_extractor" : compact ? "seo_page" : "hero");
  const idPrefix = isExtractor ? "ext" : compact ? "seo" : "hero";
  const showHistory = !compact;

  useEffect(() => {
    // History is intentionally browser-only and loaded after hydration.
    if (!showHistory) return;
    const timer = window.setTimeout(() => setHistory(loadHistory()), 0);
    return () => window.clearTimeout(timer);
  }, [showHistory]);

  function resetView() {
    setViewMode("plain");
    setHighlight(null);
  }

  function handleSeek(segmentIndex: number) {
    setViewMode("timestamped");
    setHighlight(segmentIndex);
    requestAnimationFrame(() => {
      document
        .getElementById(`${idPrefix}-seg-${segmentIndex}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    setAnalysis(null);
    setSaveMessage("");
    resetView();

    const parsedUrl = parseSocialUrl(url);
    if (!parsedUrl) {
      setStatus("error");
      setError("Please paste a valid TikTok, Instagram, or Facebook video URL.");
      trackEvent("transcribe_failure", { location: track, reason: "invalid_source" });
      return;
    }

    setStatus("loading");
    trackEvent("tool_submit", { location: track, platform: parsedUrl.platform });

    try {
      const res = await fetch("/api/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: parsedUrl.url }),
      });

      if (res.status === 429) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setStatus("error");
        setError(
          body?.error ||
            "You've reached the current transcription allowance. Try again after it resets.",
        );
        trackEvent("rate_limited", { location: track });
        trackEvent("transcribe_failure", {
          location: track,
          platform: parsedUrl.platform,
          reason: "rate_limit",
        });
        return;
      }

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        const message = body?.error || "Transcription failed. Please try another link.";
        setStatus("error");
        setError(message);
        trackEvent("transcribe_failure", {
          location: track,
          platform: parsedUrl.platform,
          reason: failureCategory(message, res.status),
        });
        return;
      }

      const data = (await res.json()) as TranscriptResult;
      setResult(data);
      setSourceUrl(parsedUrl.url);
      setAnalysis(analyzeTranscript(data.transcript, data.timestamps));
      setStatus("done");
      trackEvent("tool_result_view", { location: track, platform: parsedUrl.platform });

      const priorHistory = loadHistory();
      trackReturningUse(priorHistory.length > 0);
      if (showHistory) {
        setHistory(
          addHistory({
            url: parsedUrl.url,
            transcript: data.transcript,
            language: data.language,
            timestamps: data.timestamps,
          }),
        );
      }
    } catch {
      setStatus("error");
      const message = "Couldn't reach the transcription service. Please try again in a moment.";
      setError(message);
      trackEvent("transcribe_failure", {
        location: track,
        platform: parsedUrl.platform,
        reason: failureCategory(message),
      });
    }
  }

  function viewHistory(item: HistoryItem) {
    setResult({
      transcript: item.transcript,
      language: item.language,
      timestamps: item.timestamps,
    });
    setSourceUrl(item.url);
    setAnalysis(analyzeTranscript(item.transcript, item.timestamps));
    setStatus("done");
    setError("");
    setSaveMessage("");
    resetView();
  }

  async function handleSave() {
    if (!result || !sourceUrl || !analysis) return;
    setSaving(true);
    setSaveMessage("");
    try {
      const response = await fetch("/api/library", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sourceUrl,
          platform: detectPlatform(sourceUrl),
          transcript: result.transcript,
          language: result.language,
          timestamps: result.timestamps,
          analysis,
        }),
      });
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) throw new Error(body?.error || "Could not save this transcript.");
      setSaveMessage("Saved to your Library.");
      trackEvent("library_save", { platform: detectPlatform(sourceUrl) });
    } catch (cause) {
      setSaveMessage(cause instanceof Error ? cause.message : "Could not save this transcript.");
    } finally {
      setSaving(false);
    }
  }

  function handleCopy() {
    if (!result) return;
    navigator.clipboard.writeText(result.transcript).then(() => {
      setCopied(true);
      trackEvent("copy_result_click", { location: track });
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function handleDownloadTxt() {
    if (!result) return;
    downloadBlob(new Blob([result.transcript], { type: "text/plain;charset=utf-8" }), "transcript.txt");
    trackEvent("download_click", { format: "txt", location: track });
  }

  function handleExportCsv() {
    if (!result || !analysis) return;
    const cell = (value: string) => `"${value.replaceAll('"', '""')}"`;
    const header = ["source_url", "language", "hook", "problem", "solution", "proof", "cta", "transcript"];
    const row = [
      sourceUrl,
      result.language ?? "",
      analysis.hook.text,
      analysis.problem.text,
      analysis.solution.text,
      analysis.proof.text,
      analysis.cta.text,
      result.transcript,
    ]
      .map(cell)
      .join(",");
    downloadBlob(new Blob([`${header.join(",")}\n${row}`], { type: "text/csv;charset=utf-8" }), "script.csv");
    trackEvent("download_click", { format: "csv", location: track });
  }

  function handleExportJson() {
    if (!result || !analysis) return;
    const payload = {
      sourceUrl,
      language: result.language ?? null,
      transcript: result.transcript,
      timestamps: result.timestamps ?? [],
      analysis,
    };
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }), "script.json");
    trackEvent("download_click", { format: "json", location: track });
  }

  async function handleDownloadSubtitle(format: "srt" | "vtt") {
    if (!result?.timestamps?.length) return;
    setDownloadingFormat(format);
    try {
      const response = await fetch(`/api/export/${format}`, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ timestamps: result.timestamps, filename: "transcript" }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error || `${format.toUpperCase()} export failed.`);
      }
      const blob = await response.blob();
      downloadBlob(blob, `transcript.${format}`);
      trackEvent("download_click", { format, location: track });
    } catch (error) {
      setError(error instanceof Error ? error.message : `${format.toUpperCase()} export failed.`);
    } finally {
      setDownloadingFormat(null);
    }
  }

  const transcriptBlock = result ? (
    <TranscriptBody
      transcript={result.transcript}
      segments={result.timestamps}
      idPrefix={idPrefix}
      mode={viewMode}
      onModeChange={setViewMode}
      highlightIndex={highlight}
    />
  ) : null;

  const analysisBlock = analysis ? (
    <ScriptAnalysisPanel analysis={analysis} onSeek={handleSeek} />
  ) : null;

  return (
    <div className="relative z-10 w-full">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-iris/25 bg-surface/90 p-4 text-left shadow-[0_24px_80px_rgba(0,0,0,0.24)] backdrop-blur-xl sm:p-5"
      >
        <label
          htmlFor={`${idPrefix}-video-url`}
          className="mb-2.5 block text-[11px] font-bold uppercase tracking-[0.1em] text-irislight"
        >
          Video URL
        </label>
        <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_220px] sm:items-center">
          <input
            id={`${idPrefix}-video-url`}
            type="url"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={placeholder}
            aria-label="Video URL"
            className="min-h-12 min-w-0 w-full rounded-lg border-[1.5px] border-line bg-canvas/90 px-4 text-base text-body outline-none transition focus:border-iris focus:shadow-[0_0_0_3px_rgba(99,102,241,0.15)]"
          />
          <button
            type="submit"
            disabled={status === "loading"}
            className="inline-flex min-h-12 w-full items-center justify-center whitespace-nowrap rounded-lg border border-irislight/35 bg-iris px-5 text-[15px] font-semibold text-white transition-colors hover:bg-irisdeep disabled:opacity-60"
          >
            {status === "loading"
              ? "Transcribing…"
              : isExtractor
                ? "Extract Script — Free"
                : "Transcribe Now — Free"}
          </button>
        </div>
      </form>

      {status === "error" && (
        <p className="mt-3 text-sm text-red-400" role="alert">
          {error}
        </p>
      )}

      {status === "done" && result && (
        <div className="mt-4 rounded-2xl border border-line bg-surface/95 p-4 text-left shadow-[0_24px_80px_rgba(0,0,0,0.2)] backdrop-blur-xl sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.07em] text-irislight">
              {isExtractor ? "Script structure" : "Transcript"}
              {result.language ? ` · ${result.language}` : ""}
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
              {isExtractor ? (
                <>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-iris hover:text-body"
                  >
                    Export .csv
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-iris hover:text-body"
                  >
                    Export .json
                  </button>
                </>
              ) : null}
              {auth.plan === "pro" && result.timestamps?.length ? (
                <>
                  {(["srt", "vtt"] as const).map((format) => (
                    <button
                      key={format}
                      type="button"
                      disabled={downloadingFormat !== null}
                      onClick={() => void handleDownloadSubtitle(format)}
                      className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight transition-colors hover:bg-iris/[0.08] disabled:opacity-60"
                    >
                      {downloadingFormat === format ? "Preparing…" : `Download .${format}`}
                    </button>
                  ))}
                </>
              ) : null}
            </div>
          </div>

          {sourceUrl ? (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="mb-3 block max-w-full truncate text-[11px] text-muted underline decoration-linesub underline-offset-4"
            >
              Source: {sourceUrl}
            </a>
          ) : null}

          {isExtractor ? (
            <>
              {analysisBlock}
              <div className="mt-5 border-t border-linesub pt-4">{transcriptBlock}</div>
            </>
          ) : (
            <>
              {transcriptBlock}
              {analysisBlock}
            </>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-linesub pt-4">
            {auth.authenticated ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="rounded-lg border border-iris/50 bg-iris/[0.08] px-3.5 py-2 text-xs font-semibold text-irislight disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save to Library"}
              </button>
            ) : (
              <Link
                href="/api/auth/login"
                prefetch={false}
                className="rounded-lg border border-iris/50 bg-iris/[0.08] px-3.5 py-2 text-xs font-semibold text-irislight"
              >
                Sign in to save
              </Link>
            )}
            <Link href="/library" className="rounded-lg border border-line px-3.5 py-2 text-xs font-medium text-muted">
              Open Library
            </Link>
            <Link href="/batch" className="rounded-lg border border-line px-3.5 py-2 text-xs font-medium text-muted">
              Compare up to 10 videos
            </Link>
            {saveMessage ? <span className="text-xs text-muted" role="status">{saveMessage}</span> : null}
          </div>
          <p className="mt-4 border-t border-linesub pt-3 text-[11px] text-muted">
            {RESULT_DISCLAIMER}
          </p>
        </div>
      )}

      {showHistory && history.length > 0 && (
        <div className="mt-4 rounded-xl border border-linesub bg-canvas/40 p-4 text-left">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.07em] text-muted">
              Recent transcripts · saved on this device
            </span>
            <button
              type="button"
              onClick={() => setHistory(clearHistory())}
              className="text-[11px] text-faint transition-colors hover:text-muted"
            >
              Clear
            </button>
          </div>
          <ul className="flex flex-col divide-y divide-linesub">
            {history.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => viewHistory(item)}
                  className="flex w-full items-center justify-between gap-3 py-2 text-left"
                >
                  <span className="min-w-0 flex-1 truncate text-[13px] text-body">
                    {item.transcript.slice(0, 80) || item.url}
                  </span>
                  <span className="flex-shrink-0 text-[11px] text-faint">View</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
