import { it, expect, vi, afterEach } from "vitest";
import { outline, prepareScript } from "./studio";
import { analyzeTranscript } from "./script-analysis";
import { serializeBatchDraft, parseBatchDraft } from "./batch-draft";
import { buildEvidenceCsv } from "./batch-report";
import { submitMedia } from "./client-job";
vi.mock("./analytics", () => ({ trackEvent: vi.fn() }));
afterEach(() => vi.unstubAllGlobals());

it("keeps original timing and late evidence while excluding negated claims", () => {
  const cues = Array.from({ length: 81 }, (_, i) => ({
    start: i,
    end: i + 1,
    text: i === 0 ? "No proof at all." : i === 80 ? "We tested it on Tuesday." : "Try the next one.",
  }));
  const a = analyzeTranscript("", cues);
  expect(a.proof.segmentIndex).toBe(80);
  expect(a.proof.start).toBe(80);
});
it("persists reviewed evidence with the job, rejects stale drafts and escapes spreadsheet formulas", () => {
  const analysis = analyzeTranscript("Hello");
  analysis.proof = { method: "manual", text: '=1+1,"quotes"\n下一行' };
  const row = {
    url: "https://tiktok.com/1",
    status: "done" as const,
    creditJobId: "job",
    transcript: "@import",
    analysis,
  };
  const raw = serializeBatchDraft(row.url, [row]);
  expect(parseBatchDraft(raw)?.rows[0]).toMatchObject(row);
  expect(parseBatchDraft(raw, Date.now() + 86401000)).toBeNull();
  const csv = buildEvidenceCsv([row]);
  expect(csv).toContain('"\'=1+1,""quotes""');
  expect(csv).toContain('"\'@import"');
});
it("only includes the chosen hook and spoken lines in the voiceover", () => {
  const shots = outline("Measure once.\nCheck again.");
  shots[1].visual = "Show a tape measure";
  expect(prepareScript("Question?", shots.reverse())).toEqual({
    seconds: 13,
    spoken: "Question?\n\nCheck again.\n\nMeasure once.",
  });
  expect(prepareScript("", outline("")).spoken).toBe("");
});
it.each([false, true])("requires an affirmative answer before spending, approval %s", async (answer) => {
  vi.stubGlobal("window", { confirm: () => answer });
  const calls: Record<string, unknown>[] = [];
  vi.stubGlobal("fetch", async (path: string, opts: RequestInit) => {
    if (path === "/api/usage") return Response.json({ credits: { availableMinutes: 4 } });
    const body = JSON.parse(String(opts.body));
    calls.push(body);
    return body.useCredits
      ? Response.json({ transcript: "ok" })
      : Response.json({ reason: "free_daily_limit", requiredMinutes: 2 }, { status: 429 });
  });
  const r = await submitMedia({ url: "https://tiktok.com/" + answer, workflowMode: "single" });
  expect(r.ok).toBe(answer);
  expect(calls[0].useCredits).toBe(false);
  expect(calls).toHaveLength(answer ? 2 : 1);
  if (answer) {
    expect(calls[1].confirmedMinutes).toBe(2);
    expect(calls[1].requestId).not.toBe(calls[0].requestId);
  }
});
