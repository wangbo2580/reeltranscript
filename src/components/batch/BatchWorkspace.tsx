"use client";
import { ScriptReview } from "@/components/results/ScriptReview";
import { cleanList, selectBatch, sourceLink, sourceKey, costLabel } from "@/lib/batch-selection";
import { runGroup, jobLabels, type JobStage } from "@/lib/job-progress";
import { checkPrevious, balances, submitMedia, estimateJobs, resetLabel, type Estimate } from "@/lib/client-job";
import { bringToStudio, createTrial } from "@/lib/studio";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  analyzeTranscript,
  detectPlatform,
  type ScriptAnalysis,
  type ScriptSectionKey,
} from "@/lib/script-analysis";
import { useAuth } from "@/lib/useAuth";
import { currentFunnelAttribution, failureCategory, trackEvent } from "@/lib/analytics";
import { TranscriptBody } from "@/components/results/TranscriptBody";
import { formatTimestamp } from "@/lib/time";
import { BATCH_DRAFT_KEY, parseBatchDraft, serializeBatchDraft, type BatchDraftRow } from "@/lib/batch-draft";
import { buildEvidenceCsv, buildEvidenceMarkdown } from "@/lib/batch-report";
import { ResearchPack } from "@/components/results/ResearchPack";
import { clearPendingWorkflow, loadPendingWorkflow, rememberPendingWorkflow } from "@/lib/pending-workflow";
import { PRICE } from "@/lib/site";

type Row = {
  collected?: string;
  receiptPending?: boolean;
  phase?: JobStage;
  libraryId?: string | null;
  url: string;
  creditJobId?: string | null;
  chargedMinutes?: number;
  revision?: number;
  status: "queued" | "working" | "done" | "error";
  transcript?: string;
  language?: string;
  timestamps?: Array<{ start: number; end: number; text: string }>;
  analysis?: ScriptAnalysis;
  error?: string;
  provider?: "tikwm" | "rapidapi" | "upload" | "unknown";
};

type ApiBody = {
  libraryId?: string | null;
  transcript?: string;
  creditJobId?: string | null;
  chargedMinutes?: number;
  language?: string;
  durationSec?: number;
  timestamps?: Array<{ start: number; end: number; text: string }>;
  error?: string;
  stage?: "resolver" | "transcription" | "duration_gate" | "quota";
  reason?: string;
  upgradeEligible?: boolean;
  telemetry?: { provider?: Row["provider"] };
};

const SECTION_KEYS: ScriptSectionKey[] = ["hook", "problem", "solution", "proof", "cta"];
const STOP_WORDS = new Set([
  "about",
  "after",
  "again",
  "also",
  "because",
  "before",
  "from",
  "have",
  "into",
  "just",
  "more",
  "that",
  "their",
  "there",
  "these",
  "this",
  "those",
  "with",
  "your",
  "youre",
]);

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
  const router = useRouter();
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
  const [upgradeRecovery, setUpgradeRecovery] = useState<{ reason: string } | null>(null);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const batchLimit = auth.plan === "pro" ? 10 : 3;
  const [preview, quote] = useState<Estimate | null>(null);
  const [selected, choose] = useState<string[]>([]);
  const [excluded, exclude] = useState<number[]>([]);
  const [retain, keep] = useState(false);
  const [saveOnFinish, setSaveOnFinish] = useState(false);
  const [checking, check] = useState(false);
  const [view, changeView] = useState<"timestamped" | "plain">("timestamped");
  const draftKey = BATCH_DRAFT_KEY + ":" + (auth.userId || "guest");
  const { lines, planned } = selectBatch(input, excluded);
  const directLinks = cleanList(planned);
  const readyRows = preview?.rows.filter((r) => ["free", "pro", "confirm_credits"].includes(r.state)) ?? [];
  async function estimate() {
    quote(null);
    if (planned.length < 2 || planned.length > 100) {
      setError("Select 2 to 100 links for review.");
      return;
    }
    setError("");
    check(true);
    try {
      const estimate = await estimateJobs(
        planned.map(({ url }) => ({
          url,
          saved: rows.some((row) => sourceKey(sourceLink(row.url)) === sourceKey(url) && row.status === "done"),
        })),
        planned.length <= batchLimit,
      );
      quote(estimate);
      trackEvent("batch_estimated", { item_count: planned.length, minutes: estimate.estimatedMinutes });
    } catch {
      setError("Could not check these links. No minutes used.");
    } finally {
      check(false);
    }
  }
  async function checkFailed(only?: number){
    check(true);
    quote(null);
    setError("");
    try {
      const group=rows.map(r=>r.url).join("\n");
      const candidates=selectBatch(group,[]).planned;
      if (candidates.length !== rows.length || candidates.length > batchLimit) {
        setError("Review the links and your group limit before retrying. Your drafts are unchanged.");
        return;
      }
      const held:string[]=[];
      for(const {url,i} of candidates){
        if(rows[i].status!=="error" || (only !== undefined && only !== i)) continue;
        const state=await checkPrevious(url,true).catch(()=>"unknown");
        if(state==="none" && rows[i].receiptPending)
          held.push("Row "+(i+1)+" · receipt missing");
        else if(state!=="none" && state!=="failed")
          held.push("Row "+(i+1)+" · "+state);
      }
      if(held.length){
        setError(held.join(". ")+". No new job sent. Check your history and balance before starting a separate run.");
        return;
      }
      // Price just the requested row. Keep the original slot positions so a
      // retry cannot move a ticket, overwrite a note, or run another failure.
      const requested = only === undefined ? candidates : candidates.filter(row => row.i === only);
      const plan = await estimateJobs(requested.map(({url,i}) => ({url, saved: rows[i].status === "done"})));
      if (plan.overLimit || plan.rows.length !== requested.length ||
          plan.rows.some((item, i) => item.index !== i)) {
        setError("Could not match costs to sources. Your drafts are unchanged.");
        return;
      }
      if (only !== undefined) {
        const target = plan.rows[0];
        plan.rows = candidates.map(({ i }) => i === only ? { ...target, index: i }
          : { index: i, state: rows[i].status === "done" ? "reuse" : "unchanged" });
      }
      if(plan.rows.some((r,i)=>rows[candidates[i].i].status==="done" && r.state!=="reuse")){
        setError("Could not confirm reuse. Keep the completed drafts and check again.");
        return;
      }
      setInput(group);
      exclude([]);
      quote(plan);
    }catch{setError("Could not verify this group. Your drafts are unchanged.");}
    finally{check(false);}
  }
  function saveDraft() {
    const draftRows: BatchDraftRow[] = rows.map((row) => ({
      ...row,
      status: row.status === "working" ? "queued" : row.status,
    }));
    return JSON.stringify({ ...JSON.parse(serializeBatchDraft(input, draftRows)), projectName, projectTags });
  }

  useEffect(() => {
    if (auth.loading) return;
    quote(null);
    try {
      const returned = sessionStorage.getItem("rt-batch-return");
      const pendingReturn = returned ? JSON.parse(returned) : null;
      const raw =
        pendingReturn && (!pendingReturn.owner || pendingReturn.owner === auth.userId)
          ? pendingReturn.draft
          : localStorage.getItem(draftKey);
      const draft = raw ? parseBatchDraft(raw) : null;
      if (draft) {
        keep(!pendingReturn);
        setProjectName(String(JSON.parse(raw).projectName || ""));
        setProjectTags(String(JSON.parse(raw).projectTags || ""));
        setInput(draft.input);
        setRows(
          draft.rows.map((row) => ({
            ...row,
            status: row.status === "queued" ? "error" : row.status,
            analysis:
              row.status === "done" && row.transcript
                ? (row.analysis ?? analyzeTranscript(row.transcript, row.timestamps))
                : undefined,
          })),
        );
        if (draft.rows.length > 0) {
          setSaveMessage("Recovered your batch draft from this browser.");
          trackEvent("batch_recovered", { count: draft.rows.length });
        }
      } else if (raw) {
        localStorage.removeItem(draftKey);
      }
      const imported = JSON.parse(sessionStorage.getItem("rt-compare") || "null");
      if (
        imported &&
        imported.at > Date.now() - 900000 &&
        imported.owner === auth.userId &&
        imported.row?.status === "done"
      ) {
        const links = draft?.input.split("\n").filter((l) => l.trim() && l.trim() !== imported.row.url) ?? [];
        setInput([imported.row.url, ...links, ""].join("\n"));
        setRows([imported.row, ...(draft?.rows || []).filter((r) => r.url !== imported.row.url)]);
        setSaveMessage(
          "Transcript included. Add another link to compare without transcribing the first again.",
        );
        sessionStorage.removeItem("rt-compare");
      }
      const requested = new URLSearchParams(window.location.search).get("resume_workflow");
      const pending = requested === "batch" ? loadPendingWorkflow("/batch") : null;
      if (pending?.kind === "batch") {
        clearPendingWorkflow();
        setSaveMessage("Your input is ready. Check the current allowance before continuing.");
        trackEvent("paid_workflow_resumed", {
          workflow_mode: "batch",
          failure_reason: pending.failureReason,
          surface: "batch_workspace",
        });
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete("resume_workflow");
        window.history.replaceState(null, "", `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
      }
    } catch {
      // Local recovery is a convenience; unavailable storage must not block Batch.
    } finally {
      setHydrated(true);
    }
  }, [auth.loading, auth.userId, draftKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.removeItem("rt-batch-return");
      if (!retain || (!input.trim() && !rows.length)) {
        localStorage.removeItem(draftKey);
        return;
      }
      localStorage.setItem(draftKey, saveDraft());
    } catch {
      /* Storage can be disabled. Exports remain available. */
    }
    // saveDraft reads only the listed draft fields.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, retain, draftKey, input, rows, projectName, projectTags]);

  async function runBatch() {
    if (!preview || preview.overLimit || planned.length < 2 || !readyRows.length || running) return;
    const urls = planned.map((p) => p.url);
    const next: Row[] = urls.map((url, index) => {
      const estimate = preview.rows[index];
      const prior = rows.find((row) => sourceKey(sourceLink(row.url)) === sourceKey(url) && row.status === "done");
      if (estimate.state === "unchanged") return rows[index];
      if (estimate.state === "reuse" && prior) return prior;
      if (!readyRows.includes(estimate))
        return { url, status: "error", receiptPending: false, error: estimate.state.replaceAll("_", " ") };
      return { url, status: "queued" };
    });
    quote(null);
    choose([]);

    setError("");
    setUpgradeRecovery(null);
    setSaveMessage("");
    setRunning(true);
    setProgress({ current: 0, total: readyRows.length });
    setRows(next);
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

    const indices = next.flatMap((row, i) => row.status === "queued" ? [i] : []);
    const parallel = auth.plan === "pro" && !preview.estimatedMinutes;
    await runGroup(indices, parallel, async (index) => {
      let healthy = true;
      const estimate = preview.rows[index];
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
        const response = await submitMedia({
          url: urls[index],
          workflowMode: "batch",
          ticket: estimate.ticket,
          saveToLibrary: auth.plan === "pro" && saveOnFinish,
          report: (phase) => setRows(current => current.map((row, i) =>
            i === index && row.status === "working" ? { ...row, phase } : row)),
          batchSize: urls.length,
          confirmedMinutes: estimate.state === "confirm_credits" ? estimate.minutes : undefined,
          attribution: currentFunnelAttribution("/batch"),
        });
        const body = (await response.json().catch(() => null)) as ApiBody | null;
        if (!response.ok || !body?.transcript?.trim()) {
          const error = new Error(body?.error || "Transcription failed.") as Error & {
            stage?: ApiBody["stage"];
            reason?: string;
            status?: number;
            upgradeEligible?: boolean;
          };
          error.stage = body?.stage;
          error.reason = body?.reason;
          error.status = response.status;
          error.upgradeEligible = body?.upgradeEligible;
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
                  libraryId: body.libraryId,
                  collected: new Date().toISOString(),
                  transcript: body.transcript,
                  creditJobId: body.creditJobId,
                  chargedMinutes: body.chargedMinutes,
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
        const failure = cause as {reason?: string; status?: number};
        const receiptPending = !failure.status || failure.reason === "pending" ||
          failure.reason === "already_submitted" || (failure.status >= 500 && !failure.reason);
        setRows((current) =>
          current.map((row, rowIndex) =>
            rowIndex === index
              ? { ...row, status: "error", receiptPending, error: cause instanceof Error ? cause.message : "Failed" }
              : row,
          ),
        );
        failed += 1;
        const typed = cause as Error & {
          stage?: ApiBody["stage"];
          reason?: string;
          status?: number;
          upgradeEligible?: boolean;
        };
        trackEvent(typed.stage === "resolver" ? "resolver_failed" : "transcription_failed", {
          ...itemContext,
          outcome: "failed",
          failure_reason: typed.reason || failureCategory(typed.message, typed.status),
          http_status: typed.status,
        });
        healthy = !(!typed.status || typed.status >= 500 || typed.status === 429 || typed.status === 409 || typed.reason === "resolver_rate_limited");
        if (typed.upgradeEligible) setUpgradeRecovery({ reason: typed.reason ?? "free_limit" });
      }
      setProgress(prev => prev ? { ...prev, current: prev.current + 1 } : prev);
      return healthy;
    });
    setProgress(null);
    setRunning(false);
    trackEvent("batch_completed", {
      platform: batchPlatform,
      item_count: urls.length,
      succeeded,
      failed,
      elapsed_ms: Math.round(performance.now() - batchStartedAt),
    });
    void balances()
      .then((b) =>
        setSaveMessage(
          `${b.remaining} transcripts remaining · ${b.credits?.availableMinutes ?? 0} pack minutes left.${b.credits?.nextExpiryAt ? " Next expiry " + new Date(b.credits.nextExpiryAt).toLocaleDateString() : ""}`,
        ),
      )
      .catch(() => {});
  }

  function continueBatchToUpgrade() {
    if (!upgradeRecovery) return;
    try {
      sessionStorage.setItem("rt-batch-return", JSON.stringify({ draft: saveDraft(), owner: auth.userId }));
    } catch {
      setError("Download this comparison before leaving. Storage is unavailable.");
      return;
    }
    rememberPendingWorkflow({
      kind: "batch",
      returnPath: "/batch",
      failureReason: upgradeRecovery.reason,
    });
    trackEvent("limit_upgrade_click", {
      surface: "batch_workspace",
      workflow_mode: "batch",
      failure_reason: upgradeRecovery.reason,
      plan: "monthly",
    });
    router.push("/?checkout=monthly#pricing");
  }

  async function saveCompletedToLibrary() {
    const completed = rows.filter((row) => row.status === "done" && row.transcript && row.analysis);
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
            creditJobId: row.creditJobId,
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
    quote(null);
    exclude([]);
    choose([]);
    keep(false);
    setRows([]);
    setError("");
    setSaveMessage("");
    setProjectName("");
    setProjectTags("");
    setEvidenceRow(null);
    try {
      window.localStorage.removeItem(draftKey);
      window.sessionStorage.removeItem("rt-batch-return");
    } catch {
      // State is still cleared even when local storage is unavailable.
    }
  }

  function downloadCsv() {
    downloadBlob(buildEvidenceCsv(rows), "text/csv;charset=utf-8", "reeltranscript-evidence-audit.csv");
    trackEvent("result_download", {
      platform: "mixed",
      surface: "batch_workspace",
      workflow_mode: "batch",
      format: "csv",
      item_count: rows.length,
      outcome: "succeeded",
    });
  }

  function downloadMarkdown() {
    const title = projectName.trim() || "Short-video research brief";
    const tags = projectTags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 10);
    downloadBlob(
      buildEvidenceMarkdown({ rows, title, tags, repeatedHookTerms: hookTerms }),
      "text/markdown;charset=utf-8",
      "reeltranscript-evidence-audit.md",
    );
    trackEvent("result_download", {
      platform: "mixed",
      surface: "batch_workspace",
      workflow_mode: "batch",
      format: "markdown",
      item_count: rows.length,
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
    <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
      <section id="batch-workspace" className="min-w-0 rounded-xl border border-line bg-surface p-5">
        <label htmlFor="batch-urls" className="text-sm font-bold text-ink">
          Public video links
        </label>
        <p className="mt-1 text-xs leading-5 text-muted">
          One public TikTok or Reel URL per line.{" "}
          {auth.plan === "pro" ? "Up to 10 per campaign. Process up to two at once." : "Try up to 3 free using today’s allowance."}
        </p>
        <textarea
          id="batch-urls"
          value={input}
          disabled={running || checking}
          onChange={(event) => {
            setInput(event.target.value);
            quote(null);
            exclude([]);
            setError("");
          }}
          rows={5}
          placeholder={"https://www.tiktok.com/@creator/video/...\nhttps://www.instagram.com/reel/..."}
          className="mt-3 w-full resize-y rounded-lg border border-line bg-canvas p-3 text-sm leading-6 text-body outline-none focus:border-iris"
        />
        <details className="mt-2 text-sm text-body">
          <summary className="flex min-h-11 cursor-pointer items-center">
            Project name &amp; tags (optional) +
          </summary>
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
        </details>
        <label className="flex min-h-11 items-center gap-2 text-xs text-body">
          <input type="checkbox" checked={retain} onChange={(e) => keep(e.target.checked)} />
          Keep a 24-hour draft on this device
        </label>
        {!!lines.length && (
          <div className="mt-2 space-y-1 text-xs text-body">
            <p role="status">{planned.length} selected · {lines.length - planned.length} skipped. Select 2 to {batchLimit} unique links. Short links may hide duplicates.</p>
            <div className="my-2 rounded-lg border border-line p-3 leading-5">
              <button type="button" className="min-h-11 font-semibold text-irislight underline disabled:opacity-50"
                disabled={!directLinks.length || running || checking}
                onClick={() => {
                  downloadBlob(directLinks.join("\n"), "text/plain;charset=utf-8", "direct-video-links.txt");
                  trackEvent("batch_clean_list_download", { item_count: directLinks.length, surface: "batch_workspace" });
                }}>Download direct links (.txt)</button>
              <p>{directLinks.length} selected direct TikTok or Reel links. The file skips short links and unrecognized addresses. Compare TikTok video IDs and case-sensitive Reel codes before running. Downloading uses no minutes and leaves your input intact.</p>
            </div>
            {lines.map(({raw, url, i, duplicate}) => {
              const index = planned.findIndex((row) => row.i === i);
              const row = preview?.rows[index];
              return (
                <label key={i} className="flex min-h-11 min-w-0 items-center gap-2 border-b border-line">
                  <input
                    type="checkbox"
                    disabled={running || checking || !url || duplicate !== undefined}
                    checked={index >= 0}
                    onChange={(e) => {
                      quote(null);
                      setError("");
                      exclude(e.target.checked ? excluded.filter((k) => k !== i) : [...excluded, i]);
                    }}
                  />
                  <span className="min-w-0 flex-1 break-all" title={url}>
                    {i + 1}. {url || raw}
                  </span>
                  <span className="max-w-[46%] text-irislight">
                    {!url ? "Check link" : duplicate !== undefined ? "Duplicate of " + (duplicate + 1)
                      : index < 0 ? "Skipped" : row && !preview?.overLimit ? costLabel(row) : ""}
                  </span>
                </label>
              );
            })}
            {preview && (
              <p className="py-2 leading-5" role="status">
                {preview.overLimit
                  ? `Select up to ${preview.cap} links for this group.`
                  : `${readyRows.length} new · ${preview.rows.filter((r) => r.state === "reuse").length} reused · up to ${preview.estimatedMinutes} pack minutes for ready links only. Unavailable rows will be skipped.`}
                {!preview.overLimit && preview.rows.some(r => r.state === "duration_required") && " Unknown durations excluded. Check access and retry."}
                {!preview.overLimit && preview.rows.some(r => r.state === "insufficient") &&
                  " Short by " + Math.max(0, preview.estimatedMinutes + preview.rows.reduce((n,r) => n + (r.state === "insufficient" ? r.minutes ?? 0 : 0), 0) - (preview.credits?.availableMinutes ?? 0)) + " pack min across priced links."}
                {preview.credits && ` Balance ${preview.credits.availableMinutes} min.`} Reset{" "}
                {resetLabel(preview.resetAt)}.
              </p>
            )}
          </div>
        )}
        {error ? (
          <p role="alert" className="mt-3 text-sm text-red-400">
            {error}
          </p>
        ) : null}
        {upgradeRecovery ? (
          <div className="mt-3 rounded-xl border border-irislight/35 bg-iris/[0.08] p-4">
            <p className="text-sm font-semibold text-ink">Review the remaining links</p>
            <p className="mt-1 text-xs leading-5 text-muted">
              Review the failed sources. For more monthly capacity, you can return here after checkout.
            </p>
            <button
              type="button"
              onClick={continueBatchToUpgrade}
              className="mt-3 min-h-10 rounded-lg bg-iris px-4 text-sm font-semibold text-white transition hover:bg-irisdeep"
            >
              Continue with Pro — {PRICE.proMonthlyPerMo}
            </button>
          </div>
        ) : null}
        <button
          type="button"
          disabled={running || checking || auth.loading || planned.length < 2}
          onClick={() => void estimate()}
          className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-iris px-5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {auth.loading
            ? "Checking your plan…"
            : running
              ? progress
                ? `${progress.current} of ${progress.total} finished…`
                : "Preparing comparison…"
              : checking
                ? "Checking links…"
                : rows.some((r) => r.status === "error")
                  ? "Check remaining links"
                  : "Check links & cost"}
        </button>
        {!running && rows.length>=2 && rows.some(r=>r.status==="error") && (
          <button type="button" disabled={checking} onClick={() => void checkFailed()} className="mt-2 min-h-11 w-full rounded-lg border border-line px-3 text-sm text-irislight">
            Recheck failed rows in last group
          </button>
        )}
        {!running && rows.length >= 2 && rows.filter(row => row.status === "error").length > 1 && (
          <fieldset className="mt-3 text-xs text-body">
            <legend>Or check one failed source. All other rows stay in the report.</legend>
            {rows.map((row, i) => row.status === "error" && (
              <button type="button" key={row.url} disabled={checking}
                onClick={() => void checkFailed(i)}
                className="block min-h-11 w-full break-all py-2 text-left text-irislight underline">
                Check only row {i + 1} · {row.url}
              </button>
            ))}
          </fieldset>
        )}
        {progress && (
          <div className="mt-3 text-sm text-body">
            <progress aria-label="Processed videos" className="w-full accent-iris" value={progress.current} max={progress.total} />
            <p role="status">{rows.filter(r => r.status === "working").length} active · {rows.filter(r => r.status === "queued").length} waiting in this batch</p>
            <p>Keep this tab open until all videos finish.</p>
          </div>
        )}
        {auth.plan === "pro" && !running && (
          <label className="mt-3 flex items-center gap-2 text-sm text-body">
            <input type="checkbox" checked={saveOnFinish} onChange={e => setSaveOnFinish(e.target.checked)} />
            Save each new original to my private Library as it finishes
          </label>
        )}
        {preview && !preview.overLimit && readyRows.length > 0 && planned.length >= 2 && (
          <div className="mt-2 space-y-1">
            <button
              className="min-h-[50px] w-full rounded-lg bg-iris px-3 font-semibold text-white"
              disabled={running || checking}
              onClick={() => void runBatch()}
            >
              {preview.estimatedMinutes
                ? `Confirm up to ${preview.estimatedMinutes} min & run`
                : preview.rows.some(row => row.state === "unchanged")
                  ? "Run one checked link"
                  : "Run checked links"}
            </button>
            <button className="min-h-11 w-full text-sm text-muted" onClick={() => quote(null)}>
              Cancel
            </button>
          </div>
        )}
        {auth.plan !== "pro" && !auth.loading ? (
          <p className="mt-3 text-center text-xs text-muted">
            Checking links uses no minutes. New transcripts share your daily allowance. Pro supports 10
            sources.{" "}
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
            <h2 className="text-lg font-bold text-ink">Message evidence matrix</h2>
            <p className="mt-1 text-xs text-muted">
              Trace every draft field to source text; missing and failed evidence stays visible.
              Both exports include collection time when available. Use the CSV segment numbers to check the client brief.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {auth.authenticated ? (
              <button
                type="button"
                disabled={!rows.some((row) => row.status === "done") || savingToLibrary}
                onClick={() => void saveCompletedToLibrary()}
                className="rounded-lg border border-iris/40 px-3 py-2 text-xs font-semibold text-irislight disabled:opacity-40"
              >
                {savingToLibrary ? "Saving…" : "Save completed to Library"}
              </button>
            ) : rows.some((row) => row.status === "done") ? (
              <Link
                href="/api/auth/login?returnTo=%2Fbatch"
                prefetch={false}
                className="rounded-lg border border-iris/40 px-3 py-2 text-xs font-semibold text-irislight"
              >
                Sign in to save this batch
              </Link>
            ) : null}
            <button
              type="button"
              disabled={rows.length === 0 || running}
              onClick={downloadCsv}
              className="rounded-lg border border-iris/40 px-3 py-2 text-xs font-semibold text-irislight disabled:opacity-40"
            >
              Export evidence CSV
            </button>
            <button
              type="button"
              disabled={rows.length === 0 || running}
              onClick={downloadMarkdown}
              className="rounded-lg border border-iris/40 px-3 py-2 text-xs font-semibold text-irislight disabled:opacity-40"
            >
              Export client brief
            </button>
            <button
              type="button"
              disabled={checking || running || (!input && rows.length === 0)}
              onClick={clearDraft}
              className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-muted disabled:opacity-40"
            >
              Clear draft
            </button>
          </div>
        </div>
        {!running && completedRows.length > 0 ? <ResearchPack sources={rows} surface="batch" /> : null}
        {completedRows.length > 0 && (
          <div className="mt-4 space-y-2 text-sm text-body">
            <p role="status">
              {completedRows.length} completed ·{" "}
              {completedRows.reduce((n, r) => n + (r.chargedMinutes ?? 0), 0)} pack minutes across these
              results
            </p>
            {createTrial &&
              completedRows.map((r, i) => (
                <label key={r.url} className="flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selected.includes(r.url)}
                    onChange={(e) =>
                      choose(e.target.checked ? [...selected, r.url] : selected.filter((u) => u !== r.url))
                    }
                  />
                  <span className="truncate">
                    Use opening {i + 1} · {r.analysis?.hook.text}
                  </span>
                </label>
              ))}
            {createTrial && selected.length > 0 && (
              <button
                className="min-h-11 rounded-lg border border-iris px-3"
                onClick={() =>
                  bringToStudio(
                    completedRows
                      .filter((r) => selected.includes(r.url))
                      .map((r) => ({
                        url: r.url,
                        text: r.analysis!.hook.text,
                        note: r.analysis!.proof.text,
                        revision: r.revision ?? 1,
                      })),
                    router.push,
                  )
                }
              >
                Use selected openings in Create
              </button>
            )}
          </div>
        )}
        {saveMessage ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted" role="status">
            <span>{saveMessage}</span>

            {saveMessage.startsWith("Saved ") && auth.authenticated ? (
              <Link href="/library" className="font-semibold text-irislight">
                Continue in Library →
              </Link>
            ) : null}
          </div>
        ) : null}
        <p className="mt-2 text-[11px] text-faint">
          Enable the draft option to recover your work for 24 hours. Otherwise export before leaving.
        </p>
        {completedRows.length > 0 ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-3" aria-label="Cross-video summary">
            <div className="rounded-lg border border-linesub bg-canvas/50 p-3">
              <div className="text-[11px] font-bold uppercase tracking-[0.07em] text-irislight">Coverage</div>
              <div className="mt-1 text-2xl font-bold text-ink">{evidenceCoverage}%</div>
              <p className="mt-1 text-[11px] leading-5 text-muted">
                Matched or manually reviewed structure fields.
              </p>
            </div>
            <div className="rounded-lg border border-linesub bg-canvas/50 p-3">
              <div className="text-[11px] font-bold uppercase tracking-[0.07em] text-irislight">
                Repeated hook terms
              </div>
              <p className="mt-2 text-xs leading-5 text-body">
                {hookTerms.length > 0
                  ? hookTerms.join(", ")
                  : "No repeated term appears in at least two hooks."}
              </p>
            </div>
            <div className="rounded-lg border border-linesub bg-canvas/50 p-3">
              <div className="text-[11px] font-bold uppercase tracking-[0.07em] text-irislight">
                Evidence gaps
              </div>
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
                <th className="p-2">Source</th>
                <th className="p-2">Status</th>
                {SECTION_KEYS.map((key) => (
                  <th key={key} className="p-2 capitalize">
                    {key === "problem" ? "audience pain" : key === "solution" ? "offer / solution" : key}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={row.url} className="border-b border-linesub align-top">
                  <td className="max-w-48 p-2 text-body">
                    <a
                      href={row.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate underline decoration-linesub underline-offset-4"
                    >
                      {row.url}
                    </a>
                    {row.collected && <div className="mt-1 text-xs">Collected (UTC) {row.collected.slice(0,16).replace("T"," ")}</div>}
                    {row.status==="done" && <button className="min-h-11 text-irislight" type="button" onClick={()=>{setEvidenceRow(rowIndex);setEvidenceSegment(null)}}>Review source {rowIndex+1}</button>}
                  </td>
                  <td className="p-2 text-muted">{row.status === "error" ? row.error
                    : row.status === "working" && row.phase ? jobLabels[row.phase]
                    : row.status === "done" && row.libraryId === null ? "Done · save failed"
                    : row.status === "done" && row.libraryId ? "Done · saved" : row.status}</td>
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
                            {typeof evidence.segmentIndex === "number" &&
                            typeof evidence.start === "number" ? (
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
          {rows.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted">Your batch results will appear here.</p>
          ) : null}
        </div>
        {evidenceRow !== null && rows[evidenceRow]?.transcript ? (
          <div
            id={`batch-evidence-${evidenceRow}`}
            className="mt-5 rounded-xl border border-iris/30 bg-canvas/50 p-4"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-ink">Evidence transcript · row {evidenceRow + 1}</h3>
                <p className="mt-1 text-[11px] text-muted">
                  {evidenceSegment!==null ? "The highlighted segment is the source for the selected structure field." : "Check the source before quoting this working draft."}
                </p>
                <p className="text-xs text-body break-all">
                  <a href={rows[evidenceRow].url} target="_blank" rel="noreferrer" className="underline">{rows[evidenceRow].url}</a>
                  {rows[evidenceRow].collected && " · Collected "+rows[evidenceRow].collected}
                  {rows[evidenceRow].revision && " · Revision "+rows[evidenceRow].revision}
                </p>
              </div>
              <button type="button" onClick={() => setEvidenceRow(null)} className="text-xs text-muted">
                Close
              </button>
            </div>
            <ScriptReview batch key={"review:" + rows[evidenceRow].url + rows[evidenceRow].transcript}
              url={rows[evidenceRow].url} text={rows[evidenceRow].transcript!} cues={rows[evidenceRow].timestamps} />
            <TranscriptBody
              reviewCopy
              key={rows[evidenceRow].url}
              creditJobId={rows[evidenceRow].creditJobId}
              onRevision={(transcript, timestamps) =>
                setRows((old) =>
                  old.map((r, i) =>
                    i !== evidenceRow
                      ? r
                      : {
                          ...r,
                          transcript,
                          timestamps,
                          revision: (r.revision ?? 1) + 1,
                          analysis: analyzeTranscript(transcript, timestamps),
                        },
                  ),
                )
              }
              transcript={rows[evidenceRow].transcript!}
              segments={rows[evidenceRow].timestamps}
              idPrefix={`batch-${evidenceRow}`}
              mode={view}
              onModeChange={changeView}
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
