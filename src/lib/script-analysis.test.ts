import { describe, it, expect } from "vitest";
import { analyzeTranscript, evidenceText } from "@/lib/script-analysis";
import type { Segment } from "@/server/srt";

const NOT_CLEAR = "Not clearly stated in the transcript.";

describe("analyzeTranscript", () => {
  it("maps the hook to its segment timestamp when segments are provided", () => {
    const segments: Segment[] = [
      { start: 0, end: 3, text: "Here's the biggest mistake people make." },
      { start: 3, end: 6, text: "The problem is you never follow up." },
      { start: 6, end: 9, text: "Follow me for more tips." },
    ];
    const transcript = segments.map((s) => s.text).join(" ");
    const analysis = analyzeTranscript(transcript, segments);

    expect(analysis.hook.text).toContain("biggest mistake");
    expect(analysis.hook.method).toBe("matched");
    expect(analysis.hook.segmentIndex).toBe(0);
    expect(analysis.hook.start).toBe(0);

    // "follow" is a CTA word and appears last.
    expect(analysis.cta.text.toLowerCase()).toContain("follow me");
    expect(typeof analysis.cta.start).toBe("number");
  });

  it("leaves a section unresolved instead of inventing one", () => {
    const analysis = analyzeTranscript("Just a plain neutral sentence with nothing notable.");
    expect(analysis.cta.text).toBe(NOT_CLEAR);
    expect(analysis.cta.method).toBe("unresolved");
    expect(analysis.cta.start).toBeUndefined();
  });

  it("works without segments (no timestamps attached)", () => {
    const analysis = analyzeTranscript("This is the opening. The fix is simple.");
    expect(analysis.hook.method).toBe("matched");
    expect(analysis.hook.segmentIndex).toBeUndefined();
  });
});

describe("evidenceText", () => {
  it("reads the text field from an evidence object", () => {
    expect(evidenceText({ text: "hi", method: "matched" })).toBe("hi");
  });
  it("tolerates a legacy string value", () => {
    expect(evidenceText("legacy")).toBe("legacy");
  });
  it("falls back for undefined", () => {
    expect(evidenceText(undefined)).toBe(NOT_CLEAR);
  });
});
