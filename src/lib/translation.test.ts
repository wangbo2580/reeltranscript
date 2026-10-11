import { describe, expect, it } from "vitest";
import {
  isTranslationLanguage,
  translatedPlainText,
  translatedSubtitle,
  type TranslatedSegment,
} from "@/lib/translation";

const translated: TranslatedSegment[] = [
  {
    start: 0,
    end: 2,
    text: "Hello",
    sourceText: "Hola",
    translatedText: "Hello",
  },
];

describe("translation helpers", () => {
  it("uses an allowlist for target languages", () => {
    expect(isTranslationLanguage("Japanese")).toBe(true);
    expect(isTranslationLanguage("Klingon")).toBe(false);
  });

  it("creates plain, translated, and bilingual exports", () => {
    expect(translatedPlainText(translated)).toBe("Hello");
    expect(translatedSubtitle(translated, "srt", false)).toContain("\nHello\n");
    expect(translatedSubtitle(translated, "vtt", true)).toContain("Hola\nHello");
    const corrected = [{ ...translated[0], sourceText: "Hola, amiga", translatedText: "Hello, friend" }];
    expect(translatedSubtitle(corrected, "srt", true)).toContain("Hola, amiga\nHello, friend");
  });
});
