import assert from "node:assert/strict";
import test from "node:test";
import { analyzeTranscript } from "../src/lib/script-analysis";

test("script analysis retains timestamp evidence", () => {
  const segments = [
    { start: 0, end: 2, text: "Stop wasting time on weak hooks." },
    { start: 2, end: 5, text: "Here is how to open with a clear promise." },
    { start: 5, end: 7, text: "Save this and follow for more." },
  ];
  const analysis = analyzeTranscript(segments.map((segment) => segment.text).join(" "), segments);
  assert.equal(analysis.hook.segmentIndex, 0);
  assert.equal(analysis.solution.segmentIndex, 1);
  assert.equal(analysis.cta.segmentIndex, 2);
  assert.equal(analysis.cta.start, 5);
});
