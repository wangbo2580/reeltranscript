import { describe, it, expect } from "vitest";
import { segmentsToSrt, segmentsToVtt, type Segment } from "@/server/srt";

const segments: Segment[] = [
  { start: 0, end: 1.5, text: "Hello there" },
  { start: 1.5, end: 3, text: "second line" },
];

describe("segmentsToSrt", () => {
  it("numbers cues and formats comma-millisecond timecodes", () => {
    const srt = segmentsToSrt(segments);
    expect(srt).toContain("1\n00:00:00,000 --> 00:00:01,500\nHello there");
    expect(srt).toContain("2\n00:00:01,500 --> 00:00:03,000\nsecond line");
  });
});

describe("segmentsToVtt", () => {
  it("starts with the WEBVTT header and uses dot-millisecond timecodes", () => {
    const vtt = segmentsToVtt(segments);
    expect(vtt.startsWith("WEBVTT")).toBe(true);
    expect(vtt).toContain("00:00:00.000 --> 00:00:01.500");
  });
});
