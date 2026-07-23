"use client";

import { useState } from "react";
import Link from "next/link";
import { analyzeTranscript, type ScriptAnalysis } from "@/lib/script-analysis";
import { useAuth } from "@/lib/useAuth";
import { trackEvent } from "@/lib/analytics";

type Row = {
  url: string;
  status: "queued" | "working" | "done" | "error";
  transcript?: string;
  language?: string;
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
    setRunning(true);
    setRows(urls.map((url) => ({ url, status: "queued" })));
    trackEvent("batch_submit", { count: urls.length });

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
              ? { ...row, status: "done", transcript: body.transcript, language: body.language, analysis }
              : row,
          ),
        );
      } catch (cause) {
        setRows((current) =>
          current.map((row, rowIndex) =>
            rowIndex === index
              ? { ...row, status: "error", error: cause instanceof Error ? cause.message : "Failed" }
              : row,
          ),
        );
      }
    }
    setRunning(false);
    trackEvent("batch_complete", { count: urls.length });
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
      <section className="rounded-xl border border-line bg-surface p-5">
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
            Batch research requires Pro. <Link href="/#pricing" className="text-irislight">See plans</Link>
          </p>
        ) : null}
      </section>

      <section className="rounded-xl border border-line bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink">Research table</h2>
            <p className="mt-1 text-xs text-muted">Compare script structure without inventing a virality score.</p>
          </div>
          <button
            type="button"
            disabled={!rows.some((row) => row.status === "done")}
            onClick={downloadCsv}
            className="rounded-lg border border-iris/40 px-3 py-2 text-xs font-semibold text-irislight disabled:opacity-40"
          >
            Export CSV
          </button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-[900px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="p-2">Source</th><th className="p-2">Status</th><th className="p-2">Hook</th>
                <th className="p-2">Problem</th><th className="p-2">Solution</th><th className="p-2">CTA</th>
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
