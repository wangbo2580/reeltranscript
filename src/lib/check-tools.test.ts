import { describe, it, expect } from "vitest";
import { checkShare, cleanTikTokLink } from "./tiktok-check";
import { inspectSubtitles, issueCsv } from "./subtitle-check";
import { parseSocialUrl } from "./media-url";

describe("TikTok share preflight", () => {
  it("cleans links in context, deduplicates, preserves order and matches the existing intake", () => {
    const clean = "https://vm.tiktok.com/a_bCD/";
    const full = "https://www.tiktok.com/@ed.it/video/123456789";
    const r = checkShare(
      "Look! (" + clean + "?share=secret) " + clean + "#t\n【" + full + "】 https://example.net/",
    );
    expect(r).toEqual({ links: [clean, full], skipped: 1, tooLong: false });
    for (const u of r.links) expect(parseSocialUrl(u)?.platform).toBe("tiktok");
    expect(checkShare(clean + "," + full).links).toEqual([clean, full]);
    expect(cleanTikTokLink("http://vt.tiktok.com/Abcd")).toBe("https://vt.tiktok.com/Abcd");
    expect(cleanTikTokLink("https://www.tiktok.com/t/Zabcd/?a=b")).toBe("https://www.tiktok.com/t/Zabcd/");
  });
  it("rejects redirects embedded in unrelated URLs, lookalikes and non-video paths", () => {
    for (const u of [
      "https://vm.tiktok.com.bad.org/abcd",
      "https://evil.org/?target=https://vm.tiktok.com/abcd",
      "https://x@vm.tiktok.com/abcd",
      "https://vm.tiktok.com:81/abcd",
      "https://vm.tiktok.com/a/../abcd",
      "https://www.tiktok.com/@example",
      "https://tiktok.com/@abc/photo/12345678",
      "ftp://vm.tiktok.com/abcdef",
    ])
      expect(checkShare(u).links).toEqual([]);
    expect(checkShare("x".repeat(12001)).tooLong).toBe(true);
  });
});
const cue = (id: number, a: string, b: string, body = "Text") =>
  id + "\n00:00:" + a + ",000 --> 00:00:" + b + ",000\n" + body;
const codes = (s: string) => inspectSubtitles(s).issues.map((i) => i.code);
describe("subtitle validation", () => {
  it("accepts adjacent SRT cues, BOM and CRLF", () => {
    expect(
      codes("\uFEFF" + [cue(1, "00", "03"), cue(2, "03", "05")].join("\n\n").replace(/\n/g, "\r\n")),
    ).toEqual([]);
  });
  it("recognizes VTT identifiers, metadata, comments and settings", () => {
    expect(
      codes(
        "WEBVTT Title\n\nNOTE ignore\n\nSTYLE\n::cue {color:red}\n\nfirst\n00:01.010 --> 00:02.150 align:start\nHello",
      ),
    ).toEqual([]);
    expect(inspectSubtitles("00:01.010 --> 00:02.150\nHi", "vtt").issues[0].code).toBe("header");
  });
  it("reports bad timing, duration, sequence, missing gap and empty cues", () => {
    expect(codes("")).toContain("none");
    expect(codes(cue(2, "61", "03") + "\n" + cue(3, "05", "03", ""))).toEqual(
      expect.arrayContaining(["sequence", "timing", "gap", "duration", "empty"]),
    );
    expect(codes(cue(1, "01", "03").replaceAll(",", "."))).toContain("separator");
    expect(codes("00:00:00,000 --> 00:00:01,000\nHi")).toContain("number");
  });
  it("locates out-of-order and nested overlaps and exports no pasted text", () => {
    const result = inspectSubtitles(
      [cue(1, "20", "25"), cue(2, "00", "10", "=SECRET"), cue(3, "05", "06"), cue(4, "07", "09")].join(
        "\n\n",
      ),
    );
    expect(result.issues.map((i) => [i.line, i.code, i.other])).toEqual([
      [6, "order", 2],
      [10, "overlap", 6],
      [14, "overlap", 6],
    ]);
    expect(issueCsv(result.issues)).not.toContain("SECRET");
    expect(issueCsv(result.issues)).toContain("10,overlap,6");
  });
});
