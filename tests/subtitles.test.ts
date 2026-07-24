import assert from "node:assert/strict";
import test from "node:test";
import { normalizeSegments, segmentsToSrt, segmentsToVtt } from "../src/server/srt";

test("subtitle export drops malformed cues and renders valid timestamps", () => {
  const segments = normalizeSegments([
    { start: 1.25, end: 3.5, text: "Hello" },
    { start: -1, end: 2, text: "invalid" },
    { start: 4, end: 3, text: "invalid" },
  ]);
  assert.equal(segments.length, 1);
  assert.match(segmentsToSrt(segments), /00:00:01,250 --> 00:00:03,500/);
  assert.match(segmentsToVtt(segments), /00:00:01\.250 --> 00:00:03\.500/);
});
