import type { ScriptAnalysis } from "@/lib/script-analysis";
import { parseSavedTranslationDraft, type SavedTranslationDraft } from "@/lib/saved-translation";

export type PendingLibrarySave = {
  version: 1;
  createdAt: number;
  returnPath: string;
  sourceUrl: string;
  platform: string;
  transcript: string;
  creditJobId?: string | null;
  owner?: string;
  originalTranscript?: string;
  originalTimestamps?: Array<{ start: number; end: number; text: string }>;
  language?: string;
  timestamps?: Array<{ start: number; end: number; text: string }>;
  analysis: ScriptAnalysis;
  translationDraft?: SavedTranslationDraft;
};

const STORAGE_KEY = "rt_pending_library_save_v1";
export const PENDING_LIBRARY_SAVE_TTL_MS = 15 * 60 * 1000;

function isSafePath(value: unknown): value is string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//");
}

export function parsePendingLibrarySave(
  raw: string,
  expectedPath: string,
  now = Date.now(),
): PendingLibrarySave | null {
  try {
    const value = JSON.parse(raw) as Partial<PendingLibrarySave>;
    if (
      value.version !== 1 ||
      typeof value.createdAt !== "number" ||
      now - value.createdAt < 0 ||
      now - value.createdAt > PENDING_LIBRARY_SAVE_TTL_MS ||
      !isSafePath(value.returnPath) ||
      value.returnPath !== expectedPath ||
      typeof value.sourceUrl !== "string" ||
      !/^https?:\/\//i.test(value.sourceUrl) ||
      typeof value.platform !== "string" ||
      typeof value.transcript !== "string" ||
      !value.transcript.trim() ||
      value.transcript.length > 100_000 ||
      !value.analysis
    ) {
      return null;
    }
    if (value.translationDraft !== undefined) {
      const parsed = parseSavedTranslationDraft(value.translationDraft);
      if (!parsed) return null;
      value.translationDraft = parsed;
    }
    return value as PendingLibrarySave;
  } catch {
    return null;
  }
}

export function rememberPendingLibrarySave(value: Omit<PendingLibrarySave, "version" | "createdAt">): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...value, version: 1, createdAt: Date.now() }),
    );
  } catch {
    // If storage is blocked, OAuth still works; only automatic save resumption is unavailable.
  }
}

export function loadPendingLibrarySave(expectedPath: string): PendingLibrarySave | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value = parsePendingLibrarySave(raw, expectedPath);
    if (!value) window.sessionStorage.removeItem(STORAGE_KEY);
    return value;
  } catch {
    return null;
  }
}

export function clearPendingLibrarySave(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Saving succeeded; an inaccessible storage area does not change that result.
  }
}
