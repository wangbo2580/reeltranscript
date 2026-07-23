import type { Segment } from "@/server/srt";

export type ScriptSectionKey = "hook" | "problem" | "solution" | "proof" | "cta";

export type EvidenceMethod = "matched" | "unresolved";

// A section is a verbatim excerpt PLUS where it lives in the transcript, so the
// UI can jump to the exact timestamp instead of trusting a black-box label.
export type ScriptEvidence = {
  text: string;
  segmentIndex?: number;
  start?: number;
  end?: number;
  method: EvidenceMethod;
};

export type ScriptAnalysis = Record<ScriptSectionKey, ScriptEvidence>;

/** Backwards/forwards-safe read: tolerate a legacy string value if one exists. */
export function evidenceText(value: ScriptEvidence | string | undefined): string {
  if (!value) return NOT_CLEAR;
  return typeof value === "string" ? value : value.text;
}

const PROBLEM_WORDS = [
  "problem",
  "struggle",
  "stuck",
  "mistake",
  "wrong",
  "waste",
  "hard",
  "can't",
  "cannot",
  "never",
  "stop",
  "问题",
  "困难",
  "错误",
  "浪费",
  "problema",
  "difícil",
  "error",
];
const SOLUTION_WORDS = [
  "solution",
  "here's how",
  "here is how",
  "step",
  "use",
  "try",
  "instead",
  "the fix",
  "you need",
  "open with",
  "start with",
  "解决",
  "方法",
  "第一步",
  "这样做",
  "solución",
  "paso",
  "prueba",
];
const PROOF_WORDS = [
  "result",
  "because",
  "tested",
  "grew",
  "increased",
  "saved",
  "worked",
  "proof",
  "%",
  "$",
  "结果",
  "因为",
  "测试",
  "提升",
  "增长",
  "resultado",
  "porque",
  "aumentó",
];
const CTA_WORDS = [
  "follow",
  "comment",
  "share",
  "save this",
  "click",
  "link in bio",
  "try it",
  "download",
  "subscribe",
  "learn more",
  "关注",
  "评论",
  "分享",
  "收藏",
  "点击",
  "链接",
  "下载",
  "订阅",
  "sigue",
  "comenta",
  "comparte",
  "guarda",
  "haz clic",
];

const NOT_CLEAR = "Not clearly stated in the transcript.";

function splitLongPart(part: string): string[] {
  if (part.length <= 240) return [part];

  const clauses = part.split(/(?<=[,;，；])\s*/).filter(Boolean);
  if (clauses.length > 1) return clauses;

  const words = part.split(/\s+/);
  if (words.length <= 32) return [part];
  const chunks: string[] = [];
  for (let index = 0; index < words.length; index += 32) {
    chunks.push(words.slice(index, index + 32).join(" "));
  }
  return chunks;
}

function sentences(input: string): string[] {
  return input
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[.!?。！？])\s*/))
    .map((part) => part.trim())
    .filter(Boolean)
    .flatMap(splitLongPart)
    .slice(0, 80);
}

function findByWords(parts: string[], words: string[]): string | undefined {
  return parts.find((part) => {
    const lower = part.toLowerCase();
    return words.some((word) => lower.includes(word));
  });
}

function fallback(parts: string[], index: number): string {
  if (parts.length === 0) return NOT_CLEAR;
  return parts[Math.min(index, parts.length - 1)];
}

const norm = (value: string): string => value.toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Find which segment an excerpt came from, so the UI can jump to its timestamp.
 * Matches either direction (a sentence may span or sit inside a segment), then
 * falls back to the segment with the largest word overlap.
 */
function locate(
  text: string,
  segments: Segment[] | undefined,
): Pick<ScriptEvidence, "segmentIndex" | "start" | "end"> {
  if (!segments?.length || !text) return {};
  const needle = norm(text);
  if (!needle) return {};

  for (let i = 0; i < segments.length; i += 1) {
    const seg = norm(segments[i].text);
    if (seg && (needle.includes(seg) || seg.includes(needle))) {
      return { segmentIndex: i, start: segments[i].start, end: segments[i].end };
    }
  }

  const needleWords = new Set(needle.split(" ").filter((w) => w.length > 2));
  if (needleWords.size === 0) return {};
  let best = -1;
  let bestOverlap = 0;
  for (let i = 0; i < segments.length; i += 1) {
    const overlap = norm(segments[i].text)
      .split(" ")
      .filter((w) => needleWords.has(w)).length;
    if (overlap > bestOverlap) {
      bestOverlap = overlap;
      best = i;
    }
  }
  if (best === -1) return {};
  return { segmentIndex: best, start: segments[best].start, end: segments[best].end };
}

function evidence(text: string | undefined, segments: Segment[] | undefined): ScriptEvidence {
  if (!text || text === NOT_CLEAR) return { text: NOT_CLEAR, method: "unresolved" };
  return { text, method: "matched", ...locate(text, segments) };
}

/**
 * Produces an evidence-first draft of a short-form script's structure.
 * Every detected field is a verbatim excerpt from the transcript, tagged with
 * the segment/timestamp it came from when segments are available. When there
 * is no defensible match, the section is left explicitly unresolved instead
 * of inventing a score or silently assigning an unrelated sentence.
 */
export function analyzeTranscript(transcript: string, segments?: Segment[]): ScriptAnalysis {
  const parts = sentences(transcript);
  const cta = [...parts].reverse().find((part) => {
    const lower = part.toLowerCase();
    return CTA_WORDS.some((word) => lower.includes(word));
  });
  return {
    hook: evidence(parts.length ? fallback(parts, 0) : undefined, segments),
    problem: evidence(findByWords(parts, PROBLEM_WORDS), segments),
    solution: evidence(findByWords(parts, SOLUTION_WORDS), segments),
    proof: evidence(findByWords(parts, PROOF_WORDS), segments),
    cta: evidence(cta, segments),
  };
}

export function detectPlatform(url: string): "tiktok" | "instagram" | "facebook" | "other" {
  const value = url.toLowerCase();
  if (value.includes("tiktok.com")) return "tiktok";
  if (value.includes("instagram.com")) return "instagram";
  if (value.includes("facebook.com") || value.includes("fb.watch")) return "facebook";
  return "other";
}
