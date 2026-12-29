import type { Segment } from "@/server/srt";

export const BATCH_DRAFT_KEY = "rt_batch_draft_v1";
export const BATCH_DRAFT_TTL_MS = 24 * 60 * 60 * 1_000;

export type BatchDraftRow = {
  collected?: string;
  receiptPending?: boolean;
  creditJobId?: string | null;
  chargedMinutes?: number;
  revision?: number;
  analysis?: import("./script-analysis").ScriptAnalysis;
  url: string;
  status: "queued" | "done" | "error";
  transcript?: string;
  language?: string;
  timestamps?: Segment[];
  error?: string;
};

export type BatchDraft = { savedAt: number; input: string; rows: BatchDraftRow[] };

function timestamps(value: unknown): Segment[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value
    .filter((item): item is Segment =>
      Boolean(
        item &&
        typeof item === "object" &&
        typeof (item as Segment).start === "number" &&
        typeof (item as Segment).end === "number" &&
        typeof (item as Segment).text === "string",
      ),
    )
    .slice(0, 2_000);
}

export function parseBatchDraft(raw: string, now = Date.now()): BatchDraft | null {
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    if (typeof value.savedAt !== "number" || now - value.savedAt > BATCH_DRAFT_TTL_MS) return null;
    if (typeof value.input !== "string" || !Array.isArray(value.rows)) return null;

    const rows = value.rows.slice(0, 10).flatMap((entry): BatchDraftRow[] => {
      if (!entry || typeof entry !== "object") return [];
      const row = entry as Record<string, unknown>;
      if (typeof row.url !== "string" || row.url.length > 2_048) return [];
      const transcript =
        typeof row.transcript === "string" && row.transcript.length <= 100_000 ? row.transcript : undefined;
      const originalStatus = row.status;
      const status: BatchDraftRow["status"] =
        originalStatus === "done" && transcript ? "done" : originalStatus === "error" ? "error" : "queued";
      return [
        {
          url: row.url,
          receiptPending: originalStatus === "queued" || row.receiptPending === true || (originalStatus === "error" && row.receiptPending !== false),
          collected: typeof row.collected === "string" && Number.isFinite(Date.parse(row.collected)) ? new Date(row.collected).toISOString() : undefined,
          creditJobId: typeof row.creditJobId === "string" ? row.creditJobId : undefined,
          chargedMinutes: typeof row.chargedMinutes === "number" ? row.chargedMinutes : 0,
          revision: typeof row.revision === "number" ? row.revision : 1,
          analysis: validAnalysis(row.analysis) ? row.analysis : undefined,
          status,
          transcript,
          language: typeof row.language === "string" ? row.language.slice(0, 40) : undefined,
          timestamps: timestamps(row.timestamps),
          error:
            status === "queued"
              ? "Previous run was interrupted. Run the batch again to finish this URL."
              : typeof row.error === "string"
                ? row.error.slice(0, 300)
                : undefined,
        },
      ];
    });

    return { savedAt: value.savedAt, input: value.input.slice(0, 25_000), rows };
  } catch {
    return null;
  }
}

export function serializeBatchDraft(input: string, rows: BatchDraftRow[]): string {
  return JSON.stringify({ savedAt: Date.now(), input, rows: rows.slice(0, 10) });
}

function validAnalysis(value: unknown): value is import("./script-analysis").ScriptAnalysis {
  if (!value || typeof value !== "object") return false;
  const entries = value as Record<string, { text?: unknown }>;
  return ["hook", "problem", "solution", "proof", "cta"].every(
    (key) => typeof entries[key]?.text === "string",
  );
}
