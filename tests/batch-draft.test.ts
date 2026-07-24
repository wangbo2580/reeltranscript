import assert from "node:assert/strict";
import test from "node:test";
import { BATCH_DRAFT_TTL_MS, parseBatchDraft, serializeBatchDraft } from "../src/lib/batch-draft";

test("restores completed batch work without trusting stored analysis", () => {
  const now = Date.now();
  const raw = serializeBatchDraft("https://www.tiktok.com/video/1", [
    { url: "https://www.tiktok.com/video/1", status: "done", transcript: "A useful hook." },
  ]);
  const restored = parseBatchDraft(raw, now);
  assert.equal(restored?.rows[0].status, "done");
  assert.equal(restored?.rows[0].transcript, "A useful hook.");
});

test("rejects expired or malformed batch drafts", () => {
  const expired = JSON.stringify({ savedAt: 1, input: "x", rows: [] });
  assert.equal(parseBatchDraft(expired, BATCH_DRAFT_TTL_MS + 2), null);
  assert.equal(parseBatchDraft("not json"), null);
});
