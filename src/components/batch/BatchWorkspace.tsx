"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  analyzeTranscript,
  detectPlatform,
  type ScriptAnalysis,
  type ScriptSectionKey,
} from "@/lib/script-analysis";
import { useAuth } from "@/lib/useAuth";
import { failureCategory, trackEvent } from "@/lib/analytics";
import { TranscriptBody } from "@/components/results/TranscriptBody";
import { formatTimestamp } from "@/lib/time";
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
  provider?: "tikwm" | "rapidapi" | "upload" | "unknown";
};

type ApiBody = {
  transcript?: string;
  language?: string;
  durationSec?: number;
  timestamps?: Array<{ start: number; end: number; text: string }>;
  error?: string;
  stage?: "resolver" | "transcription" | "duration_gate" | "quota";
  reason?: string;
  telemetry?: { provider?: Row["provider"] };
};

const SECTION_KEYS: ScriptSectionKey[] = ["hook", "problem", "solution", "proof", "cta"];
const STOP_WORDS = new Set([
  "about", "after", "again", "also", "because", "before", "from", "have", "into", "just",
  "more", "that", "their", "there", "these", "this", "those", "with", "your", "youre",
]);

function csvCell(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}

function commonHookTerms(rows: Row[]): string[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const words = new Set(
      (row.analysis?.hook.text.toLowerCase().match(/[a-z0-9]{4,}/g) ?? []).filter(
        (word) => !STOP_WORDS.has(word),
      ),
    );
    for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8)
    .map(([word, count]) => `${word} (${count})`);
}

function downloadBlob(content: string, type: string, filename: string) {
  const href = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(href);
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
  const [projectName, setProjectName] = useState("");
  const [projectTags, setProjectTags] = useState("");
  const [evidenceRow, setEvidenceRow] = useState<number | null>(null);
  const [evidenceSegment, setEvidenceSegment] = useState<number | null>(null);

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
    setEvidenceRow(null);
    const batchStartedAt = performance.now();
    const platforms = [...new Set(urls.map(detectPlatform))];
    const batchPlatform = platforms.length === 1 ? platforms[0] : "mixed";
    trackEvent("batch_started", {
      platform: batchPlatform,
      surface: "batch_workspace",
      workflow_mode: "batch",
      item_count: urls.length,
      outcome: "started",
    });
    let succeeded = 0;
    let failed = 0;

    for (let index = 0; index < urls.length; index += 1) {
      setRows((current) =>
        current.map((row, rowIndex) => (rowIndex === index ? { ...row, status: "working" } : row)),
      );
      const itemStartedAt = performance.now();
      const platform = detectPlatform(urls[index]);
      const itemContext = {
        platform,
        surface: "batch_workspace",
        workflow_mode: "batch",
        item_index: index + 1,
      } as const;
      trackEvent("transcript_submit", { ...itemContext, outcome: "started" });
      try {
        const response = await fetch("/api/transcribe", {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ url: urls[index], workflowMode: "batch" }),
        });
        const body = (await response.json().catch(() => null)) as ApiBody | null;
        if (!response.ok || !body?.transcript) {
          const error = new Error(body?.error || "Transcription failed.") as Error & {
            stage?: ApiBody["stage"];
            reason?: string;
            status?: number;
          };
          error.stage = body?.stage;
          error.reason = body?.reason;
          error.status = response.status;
          throw error;
        }
        const analysis = analyzeTranscript(body.transcript, body.timestamps);
        const provider = body.telemetry?.provider ?? "unknown";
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
                  provider,
                }
              : row,
          ),
        );
        succeeded += 1;
        trackEvent("resolver_succeeded", { ...itemContext, provider, outcome: "succeeded" });
        trackEvent("transcription_started", { ...itemContext, provider, outcome: "started" });
        trackEvent("transcription_completed", {
          ...itemContext,
          provider,
          outcome: "succeeded",
          elapsed_ms: Math.round(performance.now() - itemStartedAt),
          duration_sec: body.durationSec,
        });
        trackEvent("analysis_viewed", {
          ...itemContext,
          provider,
          outcome: "viewed",
          evidence_coverage:
            Object.values(analysis).filter((item) => item.method !== "unresolved").length / 5,
        });
      } catch (cause) {
        setRows((current) =>
          current.map((row, rowIndex) =>
            rowIndex === index
              ? { ...row, status: "error", error: cause instanceof Error ? cause.message : "Failed" }
              : row,
          ),
        );
        failed += 1;
        const typed = cause as Error & { stage?: ApiBody["stage"]; reason?: string; status?: number };
        trackEvent(typed.stage === "resolver" ? "resolver_failed" : "transcription_failed", {
          ...itemContext,
          outcome: "failed",
          failure_reason: typed.reason || failureCategory(typed.message, typed.status),
          http_status: typed.status,
        });
      }
    }
    setRunning(false);
    trackEvent("batch_completed", {
      platform: batchPlatform,
      surface: "batch_workspace",
      workflow_mode: "batch",
      item_count: urls.length,
      succeeded,
      failed,
      outcome: failed === 0 ? "succeeded" : succeeded > 0 ? "partial" : "failed",
      elapsed_ms: Math.round(performance.now() - batchStartedAt),
    });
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
    const tags = ["batch research", ...projectTags.split(",")]
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 10);
    for (const row of completed) {
      try {
        const response = await fetch("/api/library", {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            sourceUrl: row.url,
            platform: detectPlatform(row.url),
            title: `${projectName.trim() || "Batch research"} · ${new URL(row.url).hostname}`,
            transcript: row.transcript,
            language: row.language,
            timestamps: row.timestamps,
            analysis: row.analysis,
            tags,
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
    trackEvent("library_save", {
      platform: "mixed",
      surface: "batch_workspace",
      workflow_mode: "batch",
      item_count: completed.length,
      saved,
      failed,
      outcome: failed === 0 ? "succeeded" : saved > 0 ? "partial" : "failed",
    });
    setSavingToLibrary(false);
  }

  function clearDraft() {
    setInput("");
    setRows([]);
    setError("");
    setSaveMessage("");
    setProjectName("");
    setProjectTags("");
    setEvidenceRow(null);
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
    downloadBlob(
      [header.join(","), ...lines].join("\n"),
      "text/csv;charset=utf-8",
      "reeltranscript-batch.csv",
    );
    trackEvent("result_download", {
      platform: "mixed",
      surface: "batch_workspace",
      workflow_mode: "batch",
      format: "csv",
      item_count: completed.length,
      outcome: "succeeded",
    });
  }

  function downloadMarkdown() {
    const completed = rows.filter((row) => row.status === "done" && row.analysis && row.transcript);
    const title = projectName.trim() || "Short-video research brief";
    const lines = [
      `# ${title}`,
      "",
      `Generated from ${completed.length} completed public-video transcript(s). Review every quotation against its source.`,
      "",
      "| Source | Hook | Problem | Solution | Proof | CTA |",
      "|---|---|---|---|---|---|",
      ...completed.map((row) =>
        [
          `[${row.url}](${row.url})`,
          row.analysis!.hook.text,
          row.analysis!.problem.text,
          row.analysis!.solution.text,
          row.analysis!.proof.text,
          row.analysis!.cta.text,
        ]
          .map((value) => value.replaceAll("|", "\\|"))
          .join(" | ")
          .replace(/^/, "| ")
          .concat(" |"),
      ),
      "",
      "## Evidence boundary",
      "",
      "Structure labels are rule-based drafts. Missing evidence stays explicit; no virality or causal claim is implied.",
    ];
    downloadBlob(lines.join("\n"), "text/markdown;charset=utf-8", "reeltranscript-brief.md");
    trackEvent("result_download", {
      platform: "mixed",
      surface: "batch_workspace",
      workflow_mode: "batch",
      format: "markdown",
      item_count: completed.length,
      outcome: "succeeded",
    });
  }

  function updateAnalysis(rowIndex: number, key: ScriptSectionKey, text: string) {
    setRows((current) =>
      current.map((row, index) =>
        index === rowIndex && row.analysis
          ? {
              ...row,
              analysis: {
                ...row.analysis,
                [key]: { ...row.analysis[key], text, method: "manual" as const },
              },
            }
          : row,
      ),
    );
  }

  function showEvidence(rowIndex: number, segmentIndex: number) {
    setEvidenceRow(rowIndex);
    setEvidenceSegment(segmentIndex);
    requestAnimationFrame(() => {
      document.getElementById(`batch-evidence-${rowIndex}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      requestAnimationFrame(() => {
        document.getElementById(`batch-${rowIndex}-seg-${segmentIndex}`)?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      });
    });
    trackEvent("evidence_jump", {
      platform: detectPlatform(rows[rowIndex]?.url ?? ""),
      surface: "batch_workspace",
      workflow_mode: "batch",
      outcome: "viewed",
    });
  }

  const completedRows = rows.filter((row) => row.status === "done" && row.analysis);
  const matchedEvidence = completedRows.reduce(
    (sum, row) => sum + Object.values(row.analysis!).filter((item) => item.method !== "unresolved").length,
    0,
  );
  const evidenceCoverage = completedRows.length
    ? Math.round((matchedEvidence / (completedRows.length * SECTION_KEYS.length)) * 100)
    : 0;
  const unresolvedCounts = Object.fromEntries(
    SECTION_KEYS.map((key) => [
      key,
      completedRows.filter((row) => row.analysis?.[key].method === "unresolved").length,
    ]),
  ) as Record<ScriptSectionKey, number>;
  const hookTerms = commonHookTerms(completedRows);

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <section className="min-w-0 rounded-xl border border-line bg-surface p-5">
        <label htmlFor="batch-urls" className="text-sm font-bold text-ink">
          Video URLs
        </label>
        <p className="mt-1 text-xs leading-5 text-muted">One public TikTok or Reel URL per line. Maximum 10.</p>
        <div className="mt-4 grid gap-3">
          <label className="text-xs font-medium text-muted">
            Research project
            <input
              value={projectName}
              onChange={(event) => setProjectName(event.target.value)}
              maxLength={120}
              placeholder="e.g. Summer campaign competitors"
              className="mt-1.5 min-h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-body outline-none focus:border-iris"
            />
          </label>
          <label className="text-xs font-medium text-muted">
            Project tags (comma separated)
            <input
              value={projectTags}
              onChange={(event) => setProjectTags(event.target.value)}
              placeholder="skincare, US, hook research"
              className="mt-1.5 min-h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-body outline-none focus:border-iris"
            />
          </label>
        </div>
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
              disabled={!rows.some((row) => row.status === "done")}
              onClick={downloadMarkdown}
              className="rounded-lg border border-iris/40 px-3 py-2 text-xs font-semibold text-irislight disabled:opacity-40"
            >
              Export Markdown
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
        {completedRows.length > 0 ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-3" aria-label="Cross-video summary">
            <div className="rounded-lg border border-linesub bg-canvas/50 p-3">
              <div className="text-[11px] font-bold uppercase tracking-[0.07em] text-irislight">Coverage</div>
              <div className="mt-1 text-2xl font-bold text-ink">{evidenceCoverage}%</div>
              <p className="mt-1 text-[11px] leading-5 text-muted">Matched or manually reviewed structure fields.</p>
            </div>
            <div className="rounded-lg border border-linesub bg-canvas/50 p-3">
              <div className="text-[11px] font-bold uppercase tracking-[0.07em] text-irislight">Repeated hook terms</div>
              <p className="mt-2 text-xs leading-5 text-body">
                {hookTerms.length > 0 ? hookTerms.join(", ") : "No repeated term appears in at least two hooks."}
              </p>
            </div>
            <div className="rounded-lg border border-linesub bg-canvas/50 p-3">
              <div className="text-[11px] font-bold uppercase tracking-[0.07em] text-irislight">Evidence gaps</div>
              <p className="mt-2 text-xs leading-5 text-body">
                {SECTION_KEYS.map((key) => `${key} ${unresolvedCounts[key]}`).join(" · ")}
              </p>
            </div>
          </div>
        ) : null}
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-[900px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="p-2">Source</th><th className="p-2">Status</th>
                {SECTION_KEYS.map((key) => <th key={key} className="p-2 capitalize">{key}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={row.url} className="border-b border-linesub align-top">
                  <td className="max-w-48 p-2 text-body">
                    <a href={row.url} target="_blank" rel="noreferrer" className="block truncate underline decoration-linesub underline-offset-4">
                      {row.url}
                    </a>
                  </td>
                  <td className="p-2 text-muted">{row.status === "error" ? row.error : row.status}</td>
                  {SECTION_KEYS.map((key) => {
                    const evidence = row.analysis?.[key];
                    return (
                      <td key={key} className="min-w-52 p-2 text-body">
                        {evidence ? (
                          <>
                            <textarea
                              value={evidence.text}
                              onChange={(event) => updateAnalysis(rowIndex, key, event.target.value)}
                              onBlur={() =>
                                trackEvent("research_correction", {
                                  platform: detectPlatform(row.url),
                                  surface: "batch_workspace",
                                  workflow_mode: "batch",
                                  field: key,
                                  outcome: "edited",
                                })
                              }
                              rows={4}
                              aria-label={`${key} correction for row ${rowIndex + 1}`}
                              className="w-full resize-y rounded-md border border-linesub bg-canvas/60 p-2 text-xs leading-5 text-body outline-none focus:border-iris"
                            />
                            {typeof evidence.segmentIndex === "number" && typeof evidence.start === "number" ? (
                              <button
                                type="button"
                                onClick={() => showEvidence(rowIndex, evidence.segmentIndex!)}
                                className="mt-1 font-mono text-[10px] text-irislight underline decoration-dotted underline-offset-2"
                              >
                                Evidence {formatTimestamp(evidence.start)}
                              </button>
                            ) : (
                              <span className="mt-1 block text-[10px] text-faint">No timestamp evidence</span>
                            )}
                          </>
                        ) : null}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 ? <p className="py-16 text-center text-sm text-muted">Your batch results will appear here.</p> : null}
        </div>
        {evidenceRow !== null && rows[evidenceRow]?.transcript ? (
          <div id={`batch-evidence-${evidenceRow}`} className="mt-5 rounded-xl border border-iris/30 bg-canvas/50 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-ink">Evidence transcript · row {evidenceRow + 1}</h3>
                <p className="mt-1 text-[11px] text-muted">The highlighted segment is the source for the selected structure field.</p>
              </div>
              <button type="button" onClick={() => setEvidenceRow(null)} className="text-xs text-muted">Close</button>
            </div>
            <TranscriptBody
              transcript={rows[evidenceRow].transcript!}
              segments={rows[evidenceRow].timestamps}
              idPrefix={`batch-${evidenceRow}`}
              mode="timestamped"
              onModeChange={() => {}}
              highlightIndex={evidenceSegment}
              analyticsProps={{
                platform: detectPlatform(rows[evidenceRow].url),
                surface: "batch_workspace",
                workflow_mode: "batch",
              }}
            />
          </div>
        ) : null}
      </section>
    </div>
  );
}
