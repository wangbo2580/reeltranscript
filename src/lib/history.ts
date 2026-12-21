// Client-only transcript history (localStorage). Survives refresh, stays on the
// user's device — we never upload it, so it doesn't change our "we don't store
// transcripts" server-side promise.

export type HistoryItem = {
  id: string;
  url: string;
  transcript: string;
  creditJobId?: string | null;
  owner?: string;
  translation?: {
    translatedSegments: import("./translation").TranslatedSegment[];
    targetLanguage: import("./translation").TranslationLanguage;
    provider: "qwen_mt";
  };
  originalTranscript?: string;
  originalTimestamps?: Array<{ start: number; end: number; text: string }>;
  language?: string;
  timestamps?: Array<{ start: number; end: number; text: string }>;
  createdAt: number;
};

const KEY = "rt_history_v1";
const MAX = 20;

export function loadHistory(): HistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as HistoryItem[]) : [];
  } catch {
    return [];
  }
}

export function addHistory(item: Omit<HistoryItem, "id" | "createdAt">): HistoryItem[] {
  if (typeof window === "undefined") return [];
  const entry: HistoryItem = { ...item, id: crypto.randomUUID(), createdAt: Date.now() };
  const next = [entry, ...loadHistory()].slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* quota / private mode — ignore */
  }
  return next;
}

/** True only when a successful device-local result predates today's local midnight. */
export function hasPriorDayHistory(items: HistoryItem[], now = Date.now()): boolean {
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const boundary = startOfToday.getTime();
  return items.some(
    (item) => Number.isFinite(item.createdAt) && item.createdAt > 0 && item.createdAt < boundary,
  );
}

export function clearHistory(): HistoryItem[] {
  if (typeof window !== "undefined") localStorage.removeItem(KEY);
  return [];
}
