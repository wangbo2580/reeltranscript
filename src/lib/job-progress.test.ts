import { describe, expect, it, vi } from "vitest";
import { PROGRESS_FORMAT, readJob, runGroup } from "./job-progress";

describe("transcription progress", () => {
  it("reads split frames and split UTF-8 characters without guessing progress", async () => {
    const frames = [{ phase: "resolving" }, { phase: "queued" }, { phase: "recognizing" },
      { status: 200, body: { transcript: "你好, hello" } }];
    const bytes = new TextEncoder().encode(frames.map(x => JSON.stringify(x) + "\n").join(""));
    const body = new ReadableStream({
      start(c) { for (const byte of bytes) c.enqueue(Uint8Array.of(byte)); c.close(); },
    });
    const phases: string[] = [];
    const result = await readJob(new Response(body, { headers: { "content-type": PROGRESS_FORMAT } }), p => phases.push(p));
    expect(phases).toEqual(["resolving", "queued", "recognizing"]);
    expect(await result.json()).toEqual({ transcript: "你好, hello" });
  });
  it("retains quota failures with or without a stream", async () => {
    const legacy = Response.json({ reason: "daily" }, { status: 429 });
    expect(await readJob(legacy, vi.fn())).toBe(legacy);
    const stream = new Response(JSON.stringify({ status: 402, body: { reason: "locked" } }) + "\n",
      { headers: { "content-type": PROGRESS_FORMAT } });
    const result = await readJob(stream, vi.fn());
    expect(result.status).toBe(402);
    expect((await result.json()).reason).toBe("locked");
  });
  it("rejects a dropped connection without creating a second job", async () => {
    await expect(readJob(new Response('{"phase":"queued"}\n',
      { headers: { "content-type": PROGRESS_FORMAT } }), vi.fn())).rejects.toThrow("Missing result");
  });
  it.each([false, true])("limits lanes and skips saved rows, Pro=%s", async pro => {
    let active = 0, peak = 0;
    const seen: number[] = [];
    await runGroup([0, 2, 5, 6], pro, async i => {
      seen.push(i);
      peak = Math.max(peak, ++active);
      await Promise.resolve();
      active--;
      return true;
    });
    expect(peak).toBe(pro ? 2 : 1);
    expect(seen).toEqual([0, 2, 5, 6]);
  });
  it("falls back to one lane after throttling", async () => {
    const seen: number[] = [];
    await runGroup([0,1,2,3,4], true, async i => {
      seen.push(i);
      if (i === 0) await Promise.resolve();
      return i !== 1;
    });
    expect(seen).toEqual([0,1,2,3,4]);
  });
});
