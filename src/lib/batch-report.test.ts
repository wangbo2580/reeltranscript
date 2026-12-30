import { describe, expect, it } from "vitest";
import { buildEvidenceCsv, buildEvidenceMarkdown, type BatchReportRow } from "@/lib/batch-report";
import { analyzeTranscript } from "@/lib/script-analysis";

const transcript = "Stop wasting ad spend. Use one clear proof shot. Try it today.";
const analysis = analyzeTranscript(transcript, [
  { start: 0, end: 2, text: "Stop wasting ad spend." },
  { start: 2, end: 5, text: "Use one clear proof shot." },
  { start: 5, end: 7, text: "Try it today." },
]);

const rows: BatchReportRow[] = [
  {
    url: "https://www.tiktok.com/@example/video/1",
    status: "done",
    transcript,
    language: "en",
    analysis,
  },
  {
    url: "https://www.tiktok.com/@example/video/2",
    status: "error",
    error: "Video is private.",
  },
];

describe("batch evidence exports", () => {
  it("keeps evidence timestamps and failed rows in CSV", () => {
    const csv = buildEvidenceCsv(rows);
    expect(csv).toContain("hook_timestamp");
    expect(csv).toContain('"0:00"');
    expect(csv).toContain('"error","Video is private."');
  });

  it("keeps source context, escaped notes and unfinished rows without inventing timing", () => {
    const collected = "2026-12-30T03:04:00Z";
    const input: BatchReportRow[] = [
      { ...rows[0], collected, transcript: " =1+1", analysis: {
        ...analysis, proof: { text: "A | B <tag>", method: "manual" },
      } },
      { url: "https://example.org/clip(2)", status: "queued" },
    ];
    const csv = buildEvidenceCsv(input);
    expect(csv).toContain("hook_segment_number");
    expect(csv).toContain('"\' =1+1"');
    expect(csv).toContain('"' + collected + '","1","2"');
    const brief = buildEvidenceMarkdown({ rows: input, title: "Notes\n# attach", tags: [], repeatedHookTerms: [] });
    expect(brief).toContain(collected);
    expect(brief).toContain("Pending or incomplete: 1");
    expect(brief).toContain("A \\| B \\<tag\\> [manually reviewed]");
    expect(brief).toContain("clip%282%29");
    expect(brief).not.toContain("\n# attach");
  });

  it("builds an auditable Markdown report", () => {
    const markdown = buildEvidenceMarkdown({
      rows,
      title: "Client message audit",
      tags: ["skincare", "US"],
      repeatedHookTerms: [],
    });
    expect(markdown).toContain("# Client message audit");
    expect(markdown).toContain("Evidence coverage:");
    expect(markdown).toContain("[0:00; matched]");
    expect(markdown).toContain("Video is private.");
    expect(markdown).toContain("does not claim that a video performed well");
  });
});
