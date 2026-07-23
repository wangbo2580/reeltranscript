import { describe, it, expect } from "vitest";
import { classifyDuration, effectiveDurationSec } from "@/lib/duration";
import type { Segment } from "@/server/srt";

const FREE = 300; // 5 min
const HARD = 3600; // 60 min

function seg(end: number): Segment[] {
  return [{ start: 0, end, text: "x" }];
}

describe("effectiveDurationSec", () => {
  it("prefers the reported duration", () => {
    expect(effectiveDurationSec(120, seg(999))).toBe(120);
  });
  it("falls back to the last segment end", () => {
    expect(effectiveDurationSec(0, seg(200))).toBe(200);
    expect(effectiveDurationSec(undefined, seg(200))).toBe(200);
  });
  it("returns null when nothing is measurable", () => {
    expect(effectiveDurationSec(0, undefined)).toBeNull();
    expect(effectiveDurationSec(undefined, [])).toBeNull();
  });
});

describe("classifyDuration", () => {
  const base = { segments: undefined, freeMax: FREE, hardMax: HARD };

  it("allows a free clip at 4:59", () => {
    expect(classifyDuration({ ...base, pro: false, reportedSec: 299 }).ok).toBe(true);
  });

  it("rejects a free clip at 5:01", () => {
    const v = classifyDuration({ ...base, pro: false, reportedSec: 301 });
    expect(v.ok).toBe(false);
    expect(v.ok === false && v.reason).toBe("free_max");
  });

  it("allows a pro clip at 59:59", () => {
    expect(classifyDuration({ ...base, pro: true, reportedSec: 3599 }).ok).toBe(true);
  });

  it("rejects any clip at 60:01 (hard cap)", () => {
    const free = classifyDuration({ ...base, pro: false, reportedSec: 3601 });
    const pro = classifyDuration({ ...base, pro: true, reportedSec: 3601 });
    expect(free.ok === false && free.reason).toBe("hard_max");
    expect(pro.ok === false && pro.reason).toBe("hard_max");
  });

  it("rejects a free request with unmeasurable duration (the bypass path)", () => {
    const v = classifyDuration({ ...base, pro: false, reportedSec: 0 });
    expect(v.ok).toBe(false);
    expect(v.ok === false && v.reason).toBe("unknown");
    expect(v.ok === false && v.status).toBe(422);
  });

  it("allows a pro request with unmeasurable duration (byte-capped upstream)", () => {
    const v = classifyDuration({ ...base, pro: true, reportedSec: undefined });
    expect(v.ok).toBe(true);
    expect(v.ok === true && v.durationSec).toBeNull();
  });

  it("uses the segment fallback to catch a spoofed short duration", () => {
    // Free user claimed 1s up front, but the real transcript is 10 minutes long.
    const v = classifyDuration({
      pro: false,
      reportedSec: 0,
      segments: seg(600),
      freeMax: FREE,
      hardMax: HARD,
    });
    expect(v.ok === false && v.reason).toBe("free_max");
  });
});
