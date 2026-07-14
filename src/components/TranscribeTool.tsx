"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { trackEvent } from "@/lib/analytics";
import { RESULT_DISCLAIMER } from "@/lib/site";
import { loadHistory, addHistory, clearHistory, type HistoryItem } from "@/lib/history";
import { useAuth } from "@/lib/useAuth";
import { analyzeTranscript, detectPlatform, type ScriptAnalysis } from "@/lib/script-analysis";
import { ScriptAnalysisPanel } from "@/components/results/ScriptAnalysisPanel";

type TranscriptResult = {
  transcript: string;
  language?: string;
  timestamps?: Array<{ start: number; end: number; text: string }>;
};

type Status = "idle" | "loading" | "error" | "done";

const SUPPORTED = ["tiktok.com", "instagram.com", "facebook.com", "fb.watch", "fb.com"];

function isSupportedUrl(value: string): boolean {
  const v = value.trim().toLowerCase();
  if (!/^https?:\/\//.test(v)) return false;
  return SUPPORTED.some((d) => v.includes(d));
}

type Props = {
  placeholder?: string;
  compact?: boolean;
};

export function TranscribeTool({
  placeholder = "https://www.tiktok.com/@creator/video/...",
  compact = false,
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

  const showHistory = !compact;

  useEffect(() => {
    // History is intentionally browser-only and loaded after hydration.
    if (!showHistory) return;
    const timer = window.setTimeout(() => setHistory(loadHistory()), 0);
    return () => window.clearTimeout(timer);
  }, [showHistory]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    setAnalysis(null);
    setSaveMessage("");

    if (!isSupportedUrl(url)) {
      setStatus("error");
      setError("Please paste a valid TikTok, Instagram, or Facebook video URL.");
      return;
    }

    setStatus("loading");
    trackEvent("tool_submit", { location: compact ? "seo_page" : "hero" });

    try {
      const res = await fetch("/api/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });

      if (res.status === 429) {
        setStatus("error");
        setError("You've hit today's free limit (3 per day). Upgrade to Pro for 300/month.");
        trackEvent("rate_limited", { location: compact ? "seo_page" : "hero" });
        return;
      }

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setStatus("error");
        setError(body?.error || "Transcription failed. Please try another link.");
        return;
      }

      const data = (await res.json()) as TranscriptResult;
      setResult(data);
      setSourceUrl(url.trim());
      setAnalysis(analyzeTranscript(data.transcript));
      setStatus("done");
      trackEvent("tool_result_view", { location: compact ? "seo_page" : "hero" });

      if (showHistory) {
        setHistory(
          addHistory({
            url: url.trim(),
            transcript: data.transcript,
            language: data.language,
            timestamps: data.timestamps,
          }),
        );
      }
    } catch {
      setStatus("error");
      setError("Couldn't reach the transcription service. Please try again in a moment.");
    }
  }

  function viewHistory(item: HistoryItem) {
    setResult({
      transcript: item.transcript,
      language: item.language,
      timestamps: item.timestamps,
    });
    setSourceUrl(item.url);
    setAnalysis(analyzeTranscript(item.transcript));
    setStatus("done");
    setError("");
    setSaveMessage("");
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
      trackEvent("copy_result_click");
      setTimeout(() => setCopied(false), 2000);
    });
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
    trackEvent("download_click", { format: "txt" });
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
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = `transcript.${format}`;
      a.click();
      URL.revokeObjectURL(href);
      trackEvent("download_click", { format });
    } catch (error) {
      setError(error instanceof Error ? error.message : `${format.toUpperCase()} export failed.`);
    } finally {
      setDownloadingFormat(null);
    }
  }

  return (
    <div className="relative z-10 w-full">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-line bg-surface p-4 sm:p-5"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <input
            type="url"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={placeholder}
            aria-label="Video URL"
            className="min-h-11 w-full flex-1 rounded-lg border-[1.5px] border-line bg-canvas px-4 text-base text-body outline-none transition focus:border-iris focus:shadow-[0_0_0_3px_rgba(99,102,241,0.15)]"
          />
          <button
            type="submit"
            disabled={status === "loading"}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-irislight/35 bg-iris px-6 text-[15px] font-semibold text-white transition-colors hover:bg-irisdeep disabled:opacity-60"
          >
            {status === "loading" ? "Transcribing…" : "Transcribe Now — Free"}
          </button>
        </div>
      </form>

      {status === "error" && (
        <p className="mt-3 text-sm text-red-400" role="alert">
          {error}
        </p>
      )}

      {status === "done" && result && (
        <div className="mt-4 rounded-xl border border-line bg-surface p-5 text-left">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.07em] text-irislight">
              Transcript{result.language ? ` · ${result.language}` : ""}
            </span>
            <div className="flex gap-2">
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
                      {downloadingFormat === format
                        ? "Preparing…"
                        : `Download .${format}`}
                    </button>
                  ))}
                </>
              ) : null}
            </div>
          </div>
          <p className="max-h-72 overflow-y-auto whitespace-pre-wrap break-words text-sm leading-[1.7] text-body">
            {result.transcript}
          </p>
          {analysis ? <ScriptAnalysisPanel analysis={analysis} /> : null}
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
