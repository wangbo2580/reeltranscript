import {
  isTranslationLanguage,
  type TranslatedSegment,
  type TranslationLanguage,
} from "@/lib/translation";

export type SavedTranslationDraft = {
  targetLanguage: TranslationLanguage;
  segments: TranslatedSegment[];
};

export function parseSavedTranslationDraft(value: unknown): SavedTranslationDraft | null {
  if (!value || typeof value !== "object") return null;
  const draft = value as { targetLanguage?: unknown; segments?: unknown };
  if (!isTranslationLanguage(draft.targetLanguage) ||
      !Array.isArray(draft.segments) || draft.segments.length < 1 || draft.segments.length > 2_000) {
    return null;
  }

  let totalCharacters = 0;
  let hasTranslation = false;
  let lastStart = -1;
  const segments: TranslatedSegment[] = [];
  for (const raw of draft.segments) {
    if (!raw || typeof raw !== "object") return null;
    const segment = raw as Record<string, unknown>;
    const { start, end, sourceText, translatedText } = segment;
    if (typeof start !== "number" || !Number.isFinite(start) || start < 0 || start < lastStart ||
        typeof end !== "number" || !Number.isFinite(end) || end <= start || end > 3_600 ||
        typeof sourceText !== "string" || sourceText.length > 4_000 ||
        typeof translatedText !== "string" || translatedText.length > 4_000) {
      return null;
    }
    totalCharacters += sourceText.length + translatedText.length;
    if (totalCharacters > 100_000) return null;
    hasTranslation ||= Boolean(translatedText.trim());
    segments.push({ start, end, text: sourceText, sourceText, translatedText });
    lastStart = start;
  }

  return hasTranslation ? { targetLanguage: draft.targetLanguage, segments } : null;
}
