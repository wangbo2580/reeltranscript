import { describe, expect, it } from "vitest";
import { compareLines, initialLines, propose, reviewExport, reviewSource } from "./script-review";

const track = [{ start: 0, end: 1, text: "One." }, { start: 1, end: 3, text: "Two." }];
const lines = initialLines("One. Two.", track);
describe("script review", () => {
  it("keeps the source and the separate proposal, including a rejected change", () => {
    const next = compareLines(lines, "First.\r\nLast.\r\n")!;
    expect(reviewExport("", next, "txt")).toBe("");
    next[0].choice = "revision";
    next[1].choice = "original";
    const txt = reviewExport("", next, "txt");
    expect(txt).toContain("Approved revision: First.");
    expect(txt).toContain("Transcript: Two.");
    expect(txt).not.toContain("Last.");
    expect(reviewExport("", next, "csv")).toContain('"Two.","Last.","original","Two."');
    expect(lines[0].draft).toBe("One.");
    expect(propose(next[0], "Again.").choice).toBe("pending");
    expect(propose(next[0], "One.").choice).toBe("unchanged");
  });
  it("rejects inserted or missing lines without shifting a correction", () => {
    for (const draft of ["One.", "One.\n \n", "One.\nnew\nTwo."]) expect(compareLines(lines,draft)).toBeNull();
    expect(reviewExport("", [propose(lines[0], "")], "csv")).toBe("");
  });
  it("omits invalid timing and never invents another cue", () => {
    expect(initialLines("One. Two.", [track[0],track[0]])[0].start).toBeUndefined();
    expect(initialLines("Unrelated.", track)).toHaveLength(1);
    expect(initialLines("Unrelated.", track)[0].start).toBeUndefined();
    expect(lines[0].start).toBe(0);
  });
  it("cleans share URLs and protects editable CSV fields", () => {
    expect(reviewSource("https://www.instagram.com/reel/Sample912/?igsh=hidden")).toBe("https://www.instagram.com/reel/Sample912/");
    expect(reviewSource("https://www.tiktok.com/@sample/video/7123456789012345678?foo=bar")).not.toContain("?");
    expect(reviewSource("https://bad.example/reel/Sample912/")).toBe("");
    const csv = reviewExport("", [{ ...lines[0], text: '=1,"x"', note: " @click\nline" }], "csv");
    expect(csv).toContain("\"'=1,\"\"x\"\"\"");
    expect(csv).toContain("\"' @click\nline\"");
  });
});
