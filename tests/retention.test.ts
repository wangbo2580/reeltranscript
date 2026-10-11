import assert from "node:assert/strict";
import test from "node:test";
import { hasPriorDayHistory, type HistoryItem } from "../src/lib/history";
import {
  parsePendingLibrarySave,
  PENDING_LIBRARY_SAVE_TTL_MS,
} from "../src/lib/pending-library-save";

const analysis = {
  hook: { text: "Hook", method: "matched" as const, segmentIndex: 0 },
  problem: { text: "Problem", method: "matched" as const, segmentIndex: 0 },
  solution: { text: "Solution", method: "matched" as const, segmentIndex: 0 },
  proof: { text: "Proof", method: "matched" as const, segmentIndex: 0 },
  cta: { text: "CTA", method: "matched" as const, segmentIndex: 0 },
};

function historyItem(createdAt: number): HistoryItem {
  return { id: String(createdAt), url: "https://example.com/video", transcript: "text", createdAt };
}

test("cross-day retention uses local calendar boundaries, not elapsed hours", () => {
  const now = new Date(2026, 8, 14, 0, 5).getTime();
  assert.equal(hasPriorDayHistory([historyItem(new Date(2026, 8, 13, 23, 59).getTime())], now), true);
  assert.equal(hasPriorDayHistory([historyItem(new Date(2026, 8, 14, 0, 1).getTime())], now), false);
});

test("pending Library save accepts only a fresh draft for the current path", () => {
  const now = Date.now();
  const raw = JSON.stringify({
    version: 1,
    createdAt: now,
    returnPath: "/tiktok-script-extractor",
    sourceUrl: "https://www.tiktok.com/@creator/video/123",
    platform: "tiktok",
    transcript: "A useful transcript",
    analysis,
  });
  assert.ok(parsePendingLibrarySave(raw, "/tiktok-script-extractor", now));
  assert.equal(parsePendingLibrarySave(raw, "/", now), null);
  assert.equal(
    parsePendingLibrarySave(raw, "/tiktok-script-extractor", now + PENDING_LIBRARY_SAVE_TTL_MS + 1),
    null,
  );
});

test("pending bilingual save validates edited segments before OAuth resumption", () => {
  const now = Date.now();
  const pending = {
    version: 1,
    createdAt: now,
    returnPath: "/tiktok-translator",
    sourceUrl: "https://www.tiktok.com/@creator/video/123",
    platform: "tiktok",
    transcript: "Hello",
    analysis,
    translationDraft: {
      targetLanguage: "Spanish",
      segments: [{ start: 0, end: 2, text: "stale", sourceText: "Hello", translatedText: "Hola" }],
    },
  };
  const parsed = parsePendingLibrarySave(JSON.stringify(pending), "/tiktok-translator", now);
  assert.equal(parsed?.translationDraft?.segments[0].text, "Hello");
  assert.equal(parsePendingLibrarySave(JSON.stringify({
    ...pending,
    translationDraft: { ...pending.translationDraft, targetLanguage: "Unsupported" },
  }), "/tiktok-translator", now), null);
});
