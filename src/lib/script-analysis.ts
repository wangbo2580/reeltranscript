import { parseSocialUrl } from "@/lib/media-url";

export type ScriptSectionKey = "hook" | "problem" | "solution" | "proof" | "cta";
export type EvidenceMethod = "matched" | "manual" | "unresolved";

export type ScriptEvidence = {
  text: string;
  segmentIndex?: number;
  start?: number;
  end?: number;
  method: EvidenceMethod;
};

export type ScriptAnalysis = Record<ScriptSectionKey, ScriptEvidence>;

type SegmentLike = { start: number; end: number; text: string };

const NOT_CLEAR = "Not clearly stated in the transcript.";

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
    .slice(0, 2000);
}

function unresolved(): ScriptEvidence {
  return { text: NOT_CLEAR, method: "unresolved" };
}

function evidenceParts(transcript: string, segments: SegmentLike[]): ScriptEvidence[] {
  const timestamped = segments
    .map((segment, segmentIndex) => ({ segment, segmentIndex }))
    .filter(({ segment }) => segment.text.trim().length > 0)
    .slice(0, 2000)
    .map(({ segment, segmentIndex }) => ({
      text: segment.text.trim(),
      segmentIndex,
      start: segment.start,
      end: segment.end,
      method: "matched" as const,
    }));
  if (timestamped.length > 0) return timestamped;
  return sentences(transcript).map((text) => ({ text, method: "matched" as const }));
}

function findByWords(parts: ScriptEvidence[], words: string[]): ScriptEvidence | undefined {
  return parts.find((part) => {
    const lower = part.text.toLowerCase();
    return words.some((word) => lower.includes(word));
  });
}

export function analyzeTranscript(transcript: string, segments: SegmentLike[] = []): ScriptAnalysis {
  const parts = evidenceParts(transcript, segments);
  const hook = parts[0] ?? unresolved();
  const cta = [...parts].reverse().find((part) => {
    const lower = part.text.toLowerCase();
    return CTA_WORDS.some((word) => lower.includes(word));
  });
  return {
    hook,
    problem: findByWords(parts, PROBLEM_WORDS) ?? unresolved(),
    solution: findByWords(parts, SOLUTION_WORDS) ?? unresolved(),
    proof:
      findByWords(
        parts.filter(
          (p) =>
            !/\b(?:no|not|never|without|cannot|can['’]t|didn['’]t|doesn['’]t|isn['’]t)\b|没有|并非|不能|未能/i.test(
              p.text,
            ),
        ),
        PROOF_WORDS,
      ) ?? unresolved(),
    cta: cta ?? unresolved(),
  };
}

export function detectPlatform(url: string): "tiktok" | "instagram" | "facebook" | "other" {
  return parseSocialUrl(url)?.platform ?? "other";
}
