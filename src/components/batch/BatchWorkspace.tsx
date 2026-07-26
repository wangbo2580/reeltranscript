"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { analyzeTranscript, detectPlatform, type ScriptAnalysis } from "@/lib/script-analysis";
import { useAuth } from "@/lib/useAuth";
import { trackEvent } from "@/lib/analytics";
import {
  BATCH_DRAFT_KEY,
  parseBatchDraft,
  serializeBatchDraft,
  type BatchDraftRow,
} from "@/lib/batch-draft";

type Row = {
  url: string;
  status: "queued" | "working" | "done" | "error";
  transcript?: string;
  language?: string;
  timestamps?: Array<{ start: number; end: number; text: string }>;
  analysis?: ScriptAnalysis;
  error?: string;
};

function csvCell(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}
export function BatchWorkspace() {
  const auth = useAuth();
  const [input, setInput] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [savingToLibrary, setSavingToLibrary] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(BATCH_DRAFT_KEY);
      const draft = raw ? parseBatchDraft(raw) : null;
      if (draft) {
        setInput(draft.input);
        setRows(
          draft.rows.map((row) => ({
            ...row,
            status: row.status === "queued" ? "error" : row.status,
            analysis:
              row.status === "done" && row.transcript
                ? analyzeTranscript(row.transcript, row.timestamps)
                : undefined,
          })),
        );
        if (draft.rows.length > 0) {
          setSaveMessage("Recovered your batch draft from this browser.");
          trackEvent("batch_recovered", { count: draft.rows.length });
        }
      } else if (raw) {
        window.localStorage.removeItem(BATCH_DRAFT_KEY);
      }
    } catch {
      // Local recovery is a convenience; unavailable storage must not block Batch.
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (!input.trim() && rows.length === 0) {
        window.localStorage.removeItem(BATCH_DRAFT_KEY);
        return;
      }
      const draftRows: BatchDraftRow[] = rows.map((row) => ({
        url: row.url,
        status: row.status === "working" ? "queued" : row.status,
        transcript: row.transcript,
        language: row.language,
        timestamps: row.timestamps,
        error: row.error,
      }));
      window.localStorage.setItem(BATCH_DRAFT_KEY, serializeBatchDraft(input, draftRows));
    } catch {
      // A full storage quota should not break a completed batch.
    }
  }, [hydrated, input, rows]);

  async function runBatch() {
    const urls = [...new Set(input.split(/\r?\n/).map((line) => line.trim()).filter(Boolean))];
    if (urls.length === 0 || urls.length > 10) {
      setError("Paste between 1 and 10 public video URLs, one per line.");
      return;
    }
    if (auth.plan !== "pro") {
      setError("Batch research is a Pro feature. Upgrade to process up to 10 URLs at once.");
      return;
    }

    setError("");
    setSaveMessage("");
    setRunning(true);
    setRows(urls.map((url) => ({ url, status: "queued" })));
    trackEvent("batch_submit", { count: urls.length });
    let succeeded = 0;
    let failed = 0;

    for (let index = 0; index < urls.length; index += 1) {
      setRows((current) =>
        current.map((row, rowIndex) => (rowIndex === index ? { ...row, status: "working" } : row)),
      );
      try {
        const response = await fetch("/api/transcribe", {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ url: urls[index] }),
        });
        const body = (await response.json().catch(() => null)) as {
          transcript?: string;
          language?: string;
          timestamps?: Array<{ start: number; end: number; text: string }>;
          error?: string;
        } | null;
        if (!response.ok || !body?.transcript) throw new Error(body?.error || "Transcription failed.");
        const analysis = analyzeTranscript(body.transcript, body.timestamps);
        setRows((current) =>
          current.map((row, rowIndex) =>
            rowIndex === index
              ? {
                  ...row,
                  status: "done",
                  transcript: body.transcript,
                  language: body.language,
                  timestamps: body.timestamps,
                  analysis,
                }
              : row,
          ),
        );
        succeeded += 1;
      } catch (cause) {
        setRows((current) =>
          current.map((row, rowIndex) =>
            rowIndex === index
              ? { ...row, status: "error", error: cause instanceof Error ? cause.message : "Failed" }
              : row,
          ),
        );
        failed += 1;
        trackEvent("transcribe_failure", {
          location: "batch",
          reason: "provider_or_source",
        });
      }
    }
    setRunning(false);
    trackEvent("batch_complete", { count: urls.length, succeeded, failed });
  }

  async function saveCompletedToLibrary() {
    const completed = rows.filter(
      (row) => row.status === "done" && row.transcript && row.analysis,
    );
    if (completed.length === 0) return;
    setSavingToLibrary(true);
    setSaveMessage("");
    let saved = 0;
    let failed = 0;
    for (const row of completed) {
      try {
        const response = await fetch("/api/library", {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            sourceUrl: row.url,
            platform: detectPlatform(row.url),
            title: `Batch research · ${new URL(row.url).hostname}`,
            transcript: row.transcript,
            language: row.language,
            timestamps: row.timestamps,
            analysis: row.analysis,
            tags: ["batch research"],
          }),
        });
        if (!response.ok) throw new Error("save failed");
        saved += 1;
      } catch {
        failed += 1;
      }
    }
    setSaveMessage(
      failed === 0
        ? `Saved ${saved} completed transcript(s) to your Library.`
        : `Saved ${saved}; ${failed} could not be saved. You can retry safely.`,
    );
    trackEvent("batch_library_save", { saved, failed });
    setSavingToLibrary(false);
  }

  function clearDraft() {
    setInput("");
    setRows([]);
    setError("");
    setSaveMessage("");
    try {
      window.localStorage.removeItem(BATCH_DRAFT_KEY);
    } catch {
      // State is still cleared even when local storage is unavailable.
    }
  }

  function downloadCsv() {
    const completed = rows.filter((row) => row.status === "done" && row.analysis && row.transcript);
    const header = ["url", "language", "hook", "problem", "solution", "proof", "cta", "transcript"];
    const lines = completed.map((row) =>
      [
        row.url,
        row.language ?? "",
        row.analysis!.hook.text,
        row.analysis!.problem.text,
        row.analysis!.solution.text,
        row.analysis!.proof.text,
        row.analysis!.cta.text,
        row.transcript!,
      ]
        .map(csvCell)
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const href = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = "reeltranscript-batch.csv";
    anchor.click();
    URL.revokeObjectURL(href);
    trackEvent("download_click", { format: "batch_csv" });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <section className="min-w-0 rounded-xl border border-line bg-surface p-5">
        <label htmlFor="batch-urls" className="text-sm font-bold text-ink">
          Video URLs
        </label>
        <p className="mt-1 text-xs leading-5 text-muted">One public TikTok or Reel URL per line. Maximum 10.</p>
        <textarea
          id="batch-urls"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          rows={12}
          placeholder={"https://www.tiktok.com/@creator/video/...\nhttps://www.instagram.com/reel/..."}
          className="mt-3 w-full resize-y rounded-lg border border-line bg-canvas p-3 text-sm leading-6 text-body outline-none focus:border-iris"
        />
        {error ? <p className="mt-3 text-sm text-red-400">{error}</p> : null}
        <button
          type="button"
          disabled={running || auth.loading}
          onClick={() => void runBatch()}
          className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-iris px-5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {running ? "Processing batch…" : "Analyze up to 10 videos"}
        </button>
        {auth.plan !== "pro" && !auth.loading ? (
          <p className="mt-3 text-center text-xs text-muted">
            Batch research requires Pro.{" "}
            <Link
              href="/#pricing"
              onClick={() => trackEvent("upgrade_cta_click", { location: "batch_gate" })}
              className="text-irislight"
            >
              See plans
            </Link>
          </p>
        ) : null}
      </section>

      <section className="min-w-0 rounded-xl border border-line bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink">Research table</h2>
            <p className="mt-1 text-xs text-muted">Compare script structure without inventing a virality score.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!rows.some((row) => row.status === "done") || savingToLibrary}
              onClick={() => void saveCompletedToLibrary()}
              className="rounded-lg border border-iris/40 px-3 py-2 text-xs font-semibold text-irislight disabled:opacity-40"
            >
              {savingToLibrary ? "Saving…" : "Save completed to Library"}
            </button>
            <button
              type="button"
              disabled={!rows.some((row) => row.status === "done")}
              onClick={downloadCsv}
              className="rounded-lg border border-iris/40 px-3 py-2 text-xs font-semibold text-irislight disabled:opacity-40"
            >
              Export CSV
            </button>
            <button
              type="button"
              disabled={running || (!input && rows.length === 0)}
              onClick={clearDraft}
              className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-muted disabled:opacity-40"
            >
              Clear draft
            </button>
          </div>
        </div>
        {saveMessage ? <p className="mt-3 text-xs text-muted" role="status">{saveMessage}</p> : null}
        <p className="mt-2 text-[11px] text-faint">
          Completed rows are kept in this browser for up to 24 hours so a refresh does not erase your research.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-[900px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="p-2">Source</th><th className="p-2">Status</th><th className="p-2">Hook</th>
                <th className="p-2">Problem</th><th className="p-2">Solution</th><th className="p-2">Proof</th><th className="p-2">CTA</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.url} className="border-b border-linesub align-top">
                  <td className="max-w-48 truncate p-2 text-body">{row.url}</td>
                  <td className="p-2 text-muted">{row.status === "error" ? row.error : row.status}</td>
                  <td className="max-w-52 p-2 text-body">{row.analysis?.hook.text}</td>
                  <td className="max-w-52 p-2 text-body">{row.analysis?.problem.text}</td>
                  <td className="max-w-52 p-2 text-body">{row.analysis?.solution.text}</td>
                  <td className="max-w-52 p-2 text-body">{row.analysis?.proof.text}</td>
                  <td className="max-w-52 p-2 text-body">{row.analysis?.cta.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 ? <p className="py-16 text-center text-sm text-muted">Your batch results will appear here.</p> : null}
        </div>
      </section>
    </div>
  );
}
