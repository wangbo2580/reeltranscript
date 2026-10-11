export type PendingWorkflowKind = "single" | "batch";

export type PendingWorkflow = {
  version: 1;
  createdAt: number;
  kind: PendingWorkflowKind;
  returnPath: string;
  failureReason: string;
  sourceUrl?: string;
};

const STORAGE_KEY = "rt_pending_paid_workflow_v1";
export const PENDING_WORKFLOW_TTL_MS = 24 * 60 * 60 * 1_000;

function isSafePath(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\") &&
    !value.includes("?") &&
    !value.includes("#") &&
    value.length <= 300
  );
}

function isPublicSourceUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2_048) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function parsePendingWorkflow(
  raw: string,
  expectedPath?: string,
  now = Date.now(),
): PendingWorkflow | null {
  try {
    const value = JSON.parse(raw) as Partial<PendingWorkflow>;
    if (
      value.version !== 1 ||
      typeof value.createdAt !== "number" ||
      now - value.createdAt < 0 ||
      now - value.createdAt > PENDING_WORKFLOW_TTL_MS ||
      (value.kind !== "single" && value.kind !== "batch") ||
      !isSafePath(value.returnPath) ||
      (expectedPath !== undefined && value.returnPath !== expectedPath) ||
      typeof value.failureReason !== "string" ||
      !/^[a-z0-9_~-]{1,64}$/i.test(value.failureReason) ||
      (value.kind === "single" && !isPublicSourceUrl(value.sourceUrl)) ||
      (value.kind === "batch" && value.sourceUrl !== undefined)
    ) {
      return null;
    }
    return value as PendingWorkflow;
  } catch {
    return null;
  }
}

export function rememberPendingWorkflow(
  value: Omit<PendingWorkflow, "version" | "createdAt">,
): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...value, version: 1, createdAt: Date.now() }),
    );
  } catch {
    // Checkout remains available if storage is blocked; only task resumption is unavailable.
  }
}

export function loadPendingWorkflow(expectedPath?: string): PendingWorkflow | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value = parsePendingWorkflow(raw, expectedPath);
    if (!value) window.sessionStorage.removeItem(STORAGE_KEY);
    return value;
  } catch {
    return null;
  }
}

export function clearPendingWorkflow(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Clearing a convenience draft must never affect paid access.
  }
}

export function pendingWorkflowResumeHref(workflow: PendingWorkflow): string {
  const params = new URLSearchParams({ resume_workflow: workflow.kind });
  const hash = workflow.kind === "single" ? "transcript-tool" : "batch-workspace";
  return `${workflow.returnPath}?${params.toString()}#${hash}`;
}

export function canResumePaidSingleWorkflow(
  plan: "free" | "pro" | undefined,
  availableCreditMinutes: number,
): boolean {
  return plan === "pro" || (Number.isFinite(availableCreditMinutes) && availableCreditMinutes > 0);
}
