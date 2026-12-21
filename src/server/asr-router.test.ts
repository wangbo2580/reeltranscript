import { afterEach, expect, it, vi } from "vitest";
import type { AppEnv } from "./env";
import { chooseEngine, routeAsr } from "./asr-router";
import { checkedTrack } from "./timing";
import * as legacy from "./funasr";

const input = { mediaUrl: "https://example.invalid/file", fileKey: "test.mp3",
  language: "en", paid: false, subtitles: false };
const env = {
  ASR_ROUTING: "v2", DEEPINFRA_API_KEY: "test-only",
  AI: { run: vi.fn() },
  UPLOADS: { get: async () => ({ size: 1, arrayBuffer: async () => new Uint8Array([1]).buffer }) },
} as unknown as AppEnv;
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.clearAllMocks(); });

it("routes only explicit simple free English to Cloudflare", () => {
  expect(chooseEngine(env,input)).toBe("cloudflare");
  for (const change of [{language:"zh"}, {language:undefined}, {complex:true}, {paid:true}])
    expect(chooseEngine(env,{...input,...change})).toBe("qwen");
  expect(chooseEngine({...env,ASR_ROUTING:"legacy"},input)).toBe("fun-asr");
});
it("keeps complete text without fabricated timing on a plain request", async () => {
  vi.mocked(env.AI!.run).mockResolvedValueOnce({
    text:"Hello world", transcription_info:{duration:3}, segments:[{start:0,end:1,text:"Hello"}],
  });
  const fallback = vi.spyOn(legacy,"transcribe");
  expect(await routeAsr(env,input)).toMatchObject({ transcript:"Hello world", timing:"unavailable", segments:[] });
  expect(fallback).not.toHaveBeenCalled();
});
it("uses one fallback for requested captions and preserves primary text if it fails", async () => {
  const request = vi.fn(async () => Response.json({
    text:"你好 Hi", input_length_ms:60000, segments:[{start:0,end:60.0000003,text:"你好 Hi"}],
  }));
  vi.stubGlobal("fetch",request);
  const fallback = vi.spyOn(legacy,"transcribe").mockRejectedValueOnce(new Error("offline"));
  const result = await routeAsr(env,{ ...input, paid:true, subtitles:true });
  expect(result).toMatchObject({ transcript:"你好 Hi", durationSec:60, timing:"review", engine:"qwen", fallback:true });
  expect(request).toHaveBeenCalledTimes(1);
  expect(fallback).toHaveBeenCalledTimes(1);
});
it("retains the longest observed duration and ignores malformed cues", async () => {
  vi.mocked(env.AI!.run).mockResolvedValueOnce({ text:"ok", duration:2,
    segments:[{start:0,end:320,text:"ok"},null] });
  expect(await routeAsr(env,input)).toMatchObject({durationSec:320,segments:[]});
  expect(checkedTrack([{start:0,end:1,text:"a"},{start:0.8,end:1.5,text:"b"}])).toEqual([]);
  expect(checkedTrack([{start:1,end:1.0001,text:"a"}])).toEqual([]);
});
it("does not forward arbitrary media URLs to the new providers", async () => {
  const request = vi.fn();
  vi.stubGlobal("fetch",request);
  vi.spyOn(legacy,"transcribe").mockResolvedValueOnce({transcript:"safe",durationSec:3,segments:[]});
  expect((await routeAsr(env,{...input,fileKey:undefined})).engine).toBe("fun-asr");
  expect(request).not.toHaveBeenCalled();
});
