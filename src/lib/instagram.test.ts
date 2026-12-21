import { describe, expect, it } from "vitest";
import { inspectReel, reelTrack } from "./instagram";

describe("Instagram link checks", () => {
  it.each([
    "Watch this https://www.instagram.com/reel/ABC-12_/?igsh=remove#more",
    "m.instagram.com/reels/ABC-12_/",
    "https://instagram.com/creator/reel/ABC-12_",
  ])("keeps only the Reel code from %s", (input) => {
    expect(inspectReel(input).url).toBe("https://www.instagram.com/reel/ABC-12_/");
  });

  it.each([
    "https://instagram.com.evil.test/reel/ABC123",
    "https://foo@instagram.com/reel/ABC123",
    "https://example.org/?url=https://www.instagram.com/reel/ABC123/",
    "https://instagram.com/p/ABC123/",
    "https://instagram.com/share/reel/ABC123/",
    "https://instagram.com/stories/creator/123456/",
    "https://instagram.com/creator/",
    "https://instagram.com/reel/ABC123/ https://instagram.com/reel/ABC124/",
    "https://instagram.com/reel/ABC%2f123/",
    "javascript:alert(1)",
  ])("does not submit %s", (input) => {
    expect(inspectReel(input).url).toBeUndefined();
  });
});

describe("Instagram subtitle review", () => {
  const timestamps = [{ start: 0, end: 1, text: "Hello" }, { start: 1, end: 2, text: "world" }];
  const result = { transcript: "Hello, world!", timestamps, durationSec: 2 };
  it("preserves the final line on a complete track", () => {
    expect(reelTrack(result)).toEqual(timestamps);
  });
  it("falls back to TXT for partial, overlapping, missing or out-of-bounds timing", () => {
    expect(reelTrack({ ...result, timestamps: [timestamps[0]] })).toEqual([]);
    expect(reelTrack({ ...result, timestamps: [timestamps[0], { ...timestamps[1], start: 0.9 }] })).toEqual([]);
    expect(reelTrack({ ...result, timing: "unavailable" })).toEqual([]);
    expect(reelTrack({ ...result, durationSec: 1.8 })).toEqual([]);
    expect(reelTrack({ transcript: "Hello, world!" })).toEqual([]);
  });
});
