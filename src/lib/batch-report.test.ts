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
