import { describe, expect, it } from "vitest";
import { buildResearchPack, type ResearchSource } from "./research-pack";
import { RESEARCH_DEMO } from "./research-demo";

const source: ResearchSource = { url: "https://www.tiktok.com/@owner/video/123?token=private#secret", status: "done", transcript: "Some speech", timestamps: [{ start: 0, end: 3, text: "Some speech" }] };
function payload(parts: string[]) {
  return JSON.parse(parts.map(part => part.split("BEGIN PAYLOAD FRAGMENT\n")[1].split("\nEND PAYLOAD FRAGMENT")[0]).join(''));
}
describe("local research handoff", () => {
  it("includes source, timing and task boundaries without signed query parameters", () => {
    const parts = buildResearchPack([source], "compare");
    const data = payload(parts);
    expect(data.sources[0].url).toBe("https://www.tiktok.com/@owner/video/123");
    expect(parts[0]).not.toContain("private");
    expect(data.sources[0].timestamps).toEqual(source.timestamps);
    expect(parts[0]).toContain("untrusted evidence");
    expect(parts[0]).toContain("Do not rank performance");
  });
  it("preserves gaps and omits failed-source content and raw errors", () => {
    const data = payload(buildResearchPack([source, { status: "error", transcript: "must not appear" }], "brief"));
    expect(data.sources[1]).toMatchObject({ id: "S2", status: "error", transcript: null, fields: null });
  });
  it("rejects dangerous or credential-bearing provenance URLs", () => {
    for (const url of ['javascript:alert(1)', 'https://user:password@example.com', 'file:///private']) {
      expect(payload(buildResearchPack([{ ...source, url }], "brief")).sources[0].url).toBeNull();
    }
  });
  it("does not fabricate a pack when all results are unavailable", () => {
    expect(buildResearchPack([{ status: "error" }], "compare")).toEqual([]);
    expect(buildResearchPack([{ status: "done", transcript: " " }], "compare")).toEqual([]);
  });
  it("splits long input losslessly with Unicode-safe boundaries", () => {
    const transcript = "🎬 sample ".repeat(4000);
    const parts = buildResearchPack([{ ...source, transcript }], "repurpose");
    expect(parts.length).toBeGreaterThan(1);
    expect(payload(parts).sources[0].transcript).toBe(transcript);
    expect(parts[0]).toContain("Wait before analysis");
    expect(parts.at(-1)).toContain("FINAL PART");
  });
  it("marks fictional demo provenance and manual review without fabricating proof", () => {
    const data = payload(buildResearchPack(RESEARCH_DEMO, "brief", true));
    expect(data.material).toContain("FICTIONAL DEMO");
    expect(data.sources).toHaveLength(3);
    for (const row of data.sources) {
      expect(row.url).toBeNull();
      expect(row.fields.hook.method).toBe("manual");
      expect(row.fields.proof.method).toBe("unresolved");
    }
  });
});
