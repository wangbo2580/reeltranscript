import type { ReportStage } from "@/lib/job-progress";
import type { ProviderTiming } from "./funasr";
import type { AppEnv } from "./env";
import { transcribe as funAsr, TranscribeError, type TranscribeResult } from "./funasr";
import { checkedTrack, matchesTrack } from "./timing";
import { effectiveDurationSec } from "@/lib/duration";

type Input = {
  report?: ReportStage;
  providerTiming?: ProviderTiming;
  mediaUrl: string;
  fileKey?: string;
  paid: boolean;
  language?: string;
  complex?: boolean;
  duration?: number;
  subtitles: boolean;
};
type Engine = "cloudflare" | "qwen" | "fun-asr";
type Output = TranscribeResult & { engine: Engine; fallback: boolean; timing: "available" | "review" | "unavailable" };
type Raw = {
  text?: unknown;
  language?: unknown;
  duration?: number;
  input_length_ms?: number;
  segments?: unknown;
  transcription_info?: { language?: string; duration?: number };
};
const limit = 12 * 1024 * 1024;
const cfLimit = 5 * 1024 * 1024;
const seconds = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n > 0 ? n : 0;

export function chooseEngine(env: AppEnv, input: Input): Engine {
  if (env.ASR_ROUTING !== "v2") return "fun-asr";
  if (!input.paid && !input.complex && /^en(?:-|$)/i.test(input.language ?? "") && env.AI)
    return "cloudflare";
  return env.DEEPINFRA_API_KEY ? "qwen" : "fun-asr";
}

// Only read authenticated R2 objects or resolver-selected HTTPS media on approved CDNs.
// Never follow redirects or send provider credentials to a media host.
async function source(env: AppEnv, input: Input): Promise<Blob | null> {
  if (input.fileKey) {
    const obj = await env.UPLOADS.get(input.fileKey);
    if (!obj || !obj.size || obj.size > limit) return null;
    return new Blob([await obj.arrayBuffer()], { type: obj.httpMetadata?.contentType || "audio/mpeg" });
  }
  const u = new URL(input.mediaUrl);
  if (u.protocol !== "https:" || u.port || u.username || u.password ||
      !/(^|\.)(cdninstagram\.com|fbcdn\.net|tiktokcdn\.com|tiktokcdn-us\.com|tiktokv\.com|tikwm\.com)$/i.test(u.hostname))
    return null;
  const r = await fetch(u, { redirect: "error", signal: AbortSignal.timeout(15000) });
  const size = Number(r.headers.get("content-length"));
  const type = (r.headers.get("content-type") ?? "").split(";")[0];
  if (!r.ok || !r.body || !/^(audio|video)\//i.test(type) || size > limit) {
    await r.body?.cancel();
    return null;
  }
  const reader = r.body.getReader();
  const parts: BlobPart[] = [];
  let total = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) { await reader.cancel(); return null; }
    parts.push(value.slice());
  }
  return total ? new Blob(parts, { type }) : null;
}

async function infer(env: AppEnv, input: Input, audio: Blob, engine: Engine): Promise<Raw> {
  if (engine === "cloudflare") {
    const bytes = new Uint8Array(await audio.arrayBuffer());
    let bin = "";
    for (let i = 0; i < bytes.length; i += 16384) bin += String.fromCharCode(...bytes.subarray(i, i + 16384));
    return await env.AI!.run("@cf/openai/whisper-large-v3-turbo", {
      audio: btoa(bin), task: "transcribe", language: "en",
    }) as Raw;
  }
  const form = new FormData();
  const ext = input.fileKey?.split(".").pop() || (audio.type.startsWith("video/") ? "mp4" : "mp3");
  form.append("audio", audio, "media." + ext);
  form.append("chunk_level", "segment");
  const r = await fetch("https://api.deepinfra.com/v1/inference/Qwen/Qwen3-ASR-1.7B", {
    method: "POST", body: form, redirect: "error", signal: AbortSignal.timeout(90000),
    headers: { Authorization: "Bearer " + env.DEEPINFRA_API_KEY },
  });
  if (!r.ok) throw new Error("asr_unavailable");
  return await r.json() as Raw;
}

function prepare(result: TranscribeResult, engine: Engine, fallback: boolean): Output {
  const durationSec = effectiveDurationSec(result.durationSec, result.segments) ?? 0;
  const track = checkedTrack(result.segments, durationSec);
  const segments = matchesTrack(result.transcript, track) ? track : [];
  const timing = !segments.length ? "unavailable" :
    segments.some(s => s.end - s.start > 7) ? "review" : "available";
  return { ...result, segments, durationSec, engine, fallback, timing };
}

export async function routeAsr(env: AppEnv, input: Input): Promise<Output> {
  let engine = chooseEngine(env, input);
  let primary: Output | undefined;
  if (engine !== "fun-asr") {
    try {
      const audio = await source(env, input);
      if (audio) {
        if (engine === "cloudflare" && audio.size > cfLimit) engine = env.DEEPINFRA_API_KEY ? "qwen" : "fun-asr";
        if (engine !== "fun-asr") {
          const r = await infer(env, input, audio, engine);
          const lastEnd = Array.isArray(r.segments)
            ? r.segments.reduce((max, cue) => Math.max(max, Math.round(seconds(cue?.end) * 1000) / 1000), 0) : 0;
          const duration = Math.max(lastEnd, seconds(r.duration), seconds(r.input_length_ms) / 1000,
            seconds(r.transcription_info?.duration));
          const text = typeof r.text === "string" ? r.text.trim() : "";
          if (text && duration) {
            const lang = r.transcription_info?.language ?? r.language;
            primary = prepare({
              transcript: text, language: typeof lang === "string" ? lang : undefined,
              durationSec: Math.max(duration, seconds(input.duration)),
              segments: checkedTrack(r.segments, duration),
            }, engine, false);
            if (!input.subtitles || primary.timing === "available") return primary;
          }
        }
      }
    } catch {
      // Never expose signed URLs, audio, provider payloads or credentials.
    }
  }
  try {
    const backup = prepare(await funAsr(env, input.mediaUrl, input.report, input.providerTiming), "fun-asr", engine !== "fun-asr");
    if (!primary) return backup;
    const result = backup.timing === "available" ? backup : primary;
    return { ...result, durationSec: Math.max(primary.durationSec, backup.durationSec), fallback: true };
  } catch (error) {
    if (primary) return { ...primary, fallback: true };
    if (error instanceof TranscribeError) throw error;
    throw new TranscribeError("Transcription temporarily unavailable.", 503);
  }
}
