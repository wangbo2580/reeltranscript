import { describe, expect, it } from "vitest";
import {
  transcriptSegmentsToCues,
  transcriptSegmentsToSubtitle,
} from "@/lib/transcript-subtitles";

describe("transcript subtitle export", () => {
  const segments = [
    { start: 0, end: 1.5, text: "  First line  " },
    { start: -1, end: 2, text: "Invalid" },
    { start: 1.5, end: 3, text: "Second line" },
  ];

  it("normalizes valid timed transcript segments", () => {
    expect(transcriptSegmentsToCues(segments)).toEqual([
      { index: 1, startMs: 0, endMs: 1500, text: "First line" },
      { index: 2, startMs: 1500, endMs: 3000, text: "Second line" },
    ]);
  });

  it("renders both SRT and WebVTT", () => {
    expect(transcriptSegmentsToSubtitle(segments, "srt")).toContain(
      "00:00:00,000 --> 00:00:01,500",
    );
    expect(transcriptSegmentsToSubtitle(segments, "vtt")).toContain(
      "WEBVTT\n\n00:00:00.000 --> 00:00:01.500",
    );
  });
});
