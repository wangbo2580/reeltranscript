import { transcriptSegmentsToSubtitle, type TimedTranscriptSegment } from "@/lib/transcript-subtitles";

export const TRANSLATION_LANGUAGES = [
  "English",
  "Spanish",
  "Chinese",
  "French",
  "German",
  "Japanese",
  "Portuguese",
  "Korean",
  "Arabic",
  "Hindi",
  "Italian",
  "Vietnamese",
] as const;

export type TranslationLanguage = (typeof TRANSLATION_LANGUAGES)[number];

export type TranslatedSegment = TimedTranscriptSegment & {
  sourceText: string;
  translatedText: string;
};

export function isTranslationLanguage(value: unknown): value is TranslationLanguage {
  return typeof value === "string" && TRANSLATION_LANGUAGES.includes(value as TranslationLanguage);
}

export function translatedPlainText(segments: TranslatedSegment[]): string {
  return segments.map((segment) => segment.translatedText.trim()).filter(Boolean).join("\n");
}

export function translatedSubtitle(
  segments: TranslatedSegment[],
  format: "srt" | "vtt",
  bilingual: boolean,
): string {
  return transcriptSegmentsToSubtitle(
    segments.map((segment) => ({
      start: segment.start,
      end: segment.end,
      text: bilingual
        ? `${segment.sourceText.trim()}\n${segment.translatedText.trim()}`
        : segment.translatedText.trim(),
    })),
    format,
  );
}
