import { PROGRESS_FORMAT, readJob, type ReportStage } from "./job-progress";
import { trackEvent } from "./analytics";
export type Balances = {
  pro: boolean;
  remaining: number;
  remainingSeconds?: number;
  resetAt: string;
  credits?: { availableMinutes: number; nextExpiryAt: string | null } | null;
};
export type Estimate = {
  cap: number;
  overLimit: boolean;
  rows: { index: number; state: string; ticket?: string; minutes?: number; seconds?: number }[];
  estimatedMinutes: number;
  credits: Balances["credits"];
  resetAt: string;
};
type Source = {
  report?: ReportStage;
  ticket?: string;
  saveToLibrary?: boolean;
  url?: string;
  fileKey?: string;
  durationSec?: number;
  workflowMode: string;
  batchSize?: number;
  confirmedMinutes?: number;
  languageHint?: string;
  complexAudio?: boolean;
  subtitles?: boolean;
  attribution?: unknown;
};
type JobReply = {
  transcript?: string;
  reason?: string;
  error?: string;
  resetAt?: string;
  retryAt?: string;
  requiredMinutes?: number;
};
const headers = { "content-type": "application/json" };
export async function balances(): Promise<Balances> {
  const r = await fetch("/api/usage", { cache: "no-store" });
  if (!r.ok) throw new Error("Could not check your allowance.");
  return r.json();
}
export async function estimateJobs(
  items: { url: string; saved?: boolean; durationSec?: number }[],
  resolveMissing = true,
): Promise<Estimate> {
  const r = await fetch("/api/usage", {
    method: "POST",
    headers,
    body: JSON.stringify({ items, resolveMissing }),
  });
  if (!r.ok) throw new Error("Could not check these sources. No minutes were used.");
  return r.json();
}
export function resetLabel(iso?: string) {
  if (!iso || !Number.isFinite(Date.parse(iso))) return "";
  const d = new Date(iso);
  return (
    d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    }) +
    " (" +
    d.toISOString().slice(0, 16).replace("T", " ") +
    " UTC)"
  );
}
const active = new Map<string, string>();
function journal(key: string, value?: string) {
  if (value) active.set(key, value);
  else active.delete(key);
  try {
    if (value) sessionStorage.setItem(key, value);
    else sessionStorage.removeItem(key);
  } catch {}
}
function failure(error: string, reason = "pending") {
  return Response.json({ error, reason, upgradeEligible: false }, { status: 409 });
}
async function sourceReceipt(input: Source) {
  const source = input.url || input.fileKey!;
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(source));
  const key = "rt-job-" + Array.from(new Uint8Array(hash), (x) => x.toString(16).padStart(2, "0")).join("");
  let id = active.get(key);
  try {
    id ||= sessionStorage.getItem(key) || undefined;
  } catch {}
  return { key, id };
}
export async function checkPrevious(url: string, distinguishMissing = false) {
  const { id } = await sourceReceipt({ url, workflowMode: "single" });
  if (!id) return distinguishMissing ? "none" : "unknown";
  const res = await fetch("/api/transcribe?requestId=" + encodeURIComponent(id), { cache: "no-store" });
  return res.ok ? ((await res.json()) as { state: string }).state : "unknown";
}
async function once(input: Source) {
  const { key, id } = await sourceReceipt(input);
  if (id) {
    input.report?.("checkingReceipt");
    const r = await fetch("/api/transcribe?requestId=" + encodeURIComponent(id), { cache: "no-store" }).catch(
      () => null,
    );
    const state = r?.ok ? ((await r.json()) as { state: string }).state : "unknown";
    if (state !== "failed") {
      if (state === "processing")
        return failure("This request is still running. Check again shortly. No new job was sent.");
      if (
        !window.confirm(
          (state === "completed"
            ? "This job already finished. Check your history and Library first."
            : "The last result could not be confirmed. Check the original account and balance first.") +
            " Start a separate job that may use your allowance?",
        )
      )
        return failure("No new request sent.");
    }
  }
  const requestId = crypto.randomUUID();
  journal(key, requestId);
  try {
    const { report, ...payload } = input;
    report?.(input.fileKey ? "validatingUpload" : "checking");
    const raw = await fetch("/api/transcribe", {
      method: "POST",
      headers: report ? { ...headers, accept: PROGRESS_FORMAT } : headers,
      credentials: "include",
      body: JSON.stringify({ ...payload, requestId, useCredits: !!input.confirmedMinutes }),
    });
    const response = report ? await readJob(raw, phase => {
      report(input.fileKey && (phase === "checking" || phase === "resolving") ? "validatingUpload" : phase);
    }) : raw;
    const body = (await response
      .clone()
      .json()
      .catch(() => null)) as JobReply | null;
    if (
      body &&
      (response.ok ? body.transcript?.trim() : response.status < 500 || body.reason) &&
      body.reason !== "already_submitted"
    )
      journal(key);
    return response;
  } catch {
    return failure(
      input.url ? "Connection lost. Check the previous job before starting another." : "Connection lost. Check your allowance before uploading again.",
    );
  }
}
export async function submitMedia(input: Source) {
  const r = await once(input);
  if (r.ok || input.workflowMode === "batch") return r;
  const info = (await r
    .clone()
    .json()
    .catch(() => null)) as JobReply | null;
  if (!info) return r;
  const { reason, resetAt, retryAt } = info;
  const message = [
    info.error,
    resetAt ? "Resets " + resetLabel(resetAt) + "." : "",
    retryAt ? "Retry after " + resetLabel(retryAt) + "." : "",
  ]
    .filter(Boolean)
    .join(" ");
  const stopped = Response.json({ ...info, error: message }, { status: r.status });
  if (
    !["free_daily_limit", "free_duration_limit", "monthly_job_limit", "monthly_minute_limit"].includes(
      reason || "",
    )
  )
    return stopped;
  const balance = await balances().catch(() => null);
  const available = balance?.credits?.availableMinutes ?? 0;
  if (!available) return stopped;
  let ticket = input.ticket;
  let minutes = info.requiredMinutes || Math.ceil((input.durationSec || 0) / 60);
  if (!minutes && input.url) {
    const quote = await estimateJobs([{ url: input.url }]).catch(() => null);
    const row = quote?.rows[0];
    if (!row || row.state === "too_long")
      return failure("Check the source. The maximum length is 60 minutes.");
    minutes = row.minutes ?? 0;
    ticket = row.ticket;
  }
  if (!minutes || minutes > 60)
    return failure("Length unavailable. Check the length or upload an audio file. No minutes used.");
  if (minutes > available)
    return failure(
      `This needs ${minutes} minutes. Your balance is ${available}. No minutes used. ${resetLabel(resetAt)}`,
    );
  trackEvent("minute_estimate_viewed", { minutes });
  if (
    !window.confirm(
      `${message}\n\nUse up to ${minutes} minute(s) from your pack? You have ${available} left. Cancel to keep your balance.`,
    )
  )
    return failure("Cancelled. No minutes used.", "cancelled");
  trackEvent("minutes_confirmed", { minutes });
  return once({ ...input, ticket, confirmedMinutes: minutes });
}
