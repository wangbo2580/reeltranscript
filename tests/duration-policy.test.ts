import assert from "node:assert/strict";
import test from "node:test";
import { classifyDuration, effectiveDurationSec } from "../src/lib/duration";

test("duration falls back to the last ASR segment", () => {
  assert.equal(
    effectiveDurationSec(0, [
      { start: 0, end: 10, text: "a" },
      { start: 10, end: 321.5, text: "b" },
    ]),
    321.5,
  );
});

test("unknown duration is rejected", () => {
  const verdict = classifyDuration({
    pro: false,
    reportedSec: 0,
    segments: [],
    freeMax: 300,
    hardMax: 3600,
  });
  assert.equal(verdict.ok, false);
  assert.equal(verdict.ok ? null : verdict.reason, "unknown");
});

test("post-ASR free and hard limits cannot be bypassed", () => {
  const classify = (pro: boolean, reportedSec: number) =>
    classifyDuration({ pro, reportedSec, segments: [], freeMax: 300, hardMax: 3600 });
  assert.equal(classify(false, 301).ok ? null : classify(false, 301).reason, "free_max");
  assert.equal(classify(true, 301).ok, true);
  assert.equal(classify(true, 3601).ok ? null : classify(true, 3601).reason, "hard_max");
});
