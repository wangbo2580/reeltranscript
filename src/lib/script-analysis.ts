export type ScriptSectionKey = "hook" | "problem" | "solution" | "proof" | "cta";

export type ScriptAnalysis = Record<ScriptSectionKey, string>;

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

/**
 * Produces an evidence-first draft of a short-form script's structure.
 * Every detected field is a verbatim excerpt from the transcript. When there
 * is no defensible match, the section is left explicitly unresolved instead
 * of inventing a score or silently assigning an unrelated sentence.
 */
export function analyzeTranscript(transcript: string): ScriptAnalysis {
  const parts = sentences(transcript);
  return {
    hook: fallback(parts, 0),
    problem: findByWords(parts, PROBLEM_WORDS) ?? NOT_CLEAR,
    solution: findByWords(parts, SOLUTION_WORDS) ?? NOT_CLEAR,
    proof: findByWords(parts, PROOF_WORDS) ?? NOT_CLEAR,
    cta:
      [...parts].reverse().find((part) => {
        const lower = part.toLowerCase();
        return CTA_WORDS.some((word) => lower.includes(word));
      }) ?? NOT_CLEAR,
  };
}

export function detectPlatform(url: string): "tiktok" | "instagram" | "facebook" | "other" {
  const value = url.toLowerCase();
  if (value.includes("tiktok.com")) return "tiktok";
  if (value.includes("instagram.com")) return "instagram";
  if (value.includes("facebook.com") || value.includes("fb.watch")) return "facebook";
  return "other";
}
