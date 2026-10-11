import { describe, expect, it } from "vitest";
import { parseSavedTranslationDraft } from "@/lib/saved-translation";

const valid = {
  targetLanguage: "Spanish",
  segments: [{ start: 1, end: 3, text: "untrusted", sourceText: "Hello", translatedText: "Hola" }],
};

describe("saved bilingual drafts", () => {
  it("keeps edited source and translation while deriving export text from sourceText", () => {
    expect(parseSavedTranslationDraft(valid)).toEqual({
      targetLanguage: "Spanish",
      segments: [{ start: 1, end: 3, text: "Hello", sourceText: "Hello", translatedText: "Hola" }],
    });
  });

  it("rejects unsupported languages and malformed or overlong timed segments", () => {
    expect(parseSavedTranslationDraft({ ...valid, targetLanguage: "Unknown" })).toBeNull();
    expect(parseSavedTranslationDraft({ ...valid, segments: [{ ...valid.segments[0], end: 0 }] })).toBeNull();
    expect(parseSavedTranslationDraft({ ...valid, segments: [{ ...valid.segments[0], translatedText: "x".repeat(4_001) }] })).toBeNull();
    expect(parseSavedTranslationDraft({ ...valid, segments: [{ ...valid.segments[0], translatedText: " " }] })).toBeNull();
  });
});
