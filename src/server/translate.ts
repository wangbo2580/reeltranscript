import type { AppEnv } from "./env";
import type { Segment } from "./srt";
import type { TranslatedSegment, TranslationLanguage } from "@/lib/translation";

type Fetcher = typeof fetch;

type IndexedSegment = Segment & { sourceIndex: number };

type QwenMtResponse = {
  choices?: Array<{ message?: { content?: string } }>;
  error?: { message?: string };
  message?: string;
};

export class TranslationError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const MAX_CHUNK_CHARS = 6_000;
const MAX_CHUNK_SEGMENTS = 24;
const TRANSLATION_TIMEOUT_MS = 45_000;

export function translationEndpoint(baseUrl: string): string {
  return `${baseUrl.replace(/\/$/, "")}/compatible-mode/v1/chat/completions`;
}

function escapeXml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function decodeXml(text: string): string {
  return text
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&")
    .trim();
}

export function chunkSegments(segments: Segment[]): IndexedSegment[][] {
  const chunks: IndexedSegment[][] = [];
  let current: IndexedSegment[] = [];
  let chars = 0;

  segments.forEach((segment, sourceIndex) => {
    const indexed = { ...segment, sourceIndex };
    const nextChars = segment.text.length + 48;
    if (
      current.length > 0 &&
      (current.length >= MAX_CHUNK_SEGMENTS || chars + nextChars > MAX_CHUNK_CHARS)
    ) {
      chunks.push(current);
      current = [];
      chars = 0;
    }
    current.push(indexed);
    chars += nextChars;
  });
  if (current.length > 0) chunks.push(current);
  return chunks;
}

export function parseTaggedTranslations(output: string): Map<number, string> {
  const translations = new Map<number, string>();
  const pattern = /<rt-segment\s+id=["'](\d+)["']>([\s\S]*?)<\/rt-segment>/gi;
  for (const match of output.matchAll(pattern)) {
    translations.set(Number(match[1]), decodeXml(match[2]));
  }
  return translations;
}

async function requestTranslation(
  env: AppEnv,
  content: string,
  targetLanguage: TranslationLanguage,
  fetcher: Fetcher,
): Promise<string> {
  if (!env.ALIYUN_ASR_API_KEY) {
    throw new TranslationError("Translation is not configured on the server.", 503);
  }

  let response: Response;
  try {
    response = await fetcher(translationEndpoint(env.FUNASR_BASE_URL), {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.ALIYUN_ASR_API_KEY}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: env.TRANSLATION_MODEL || "qwen-mt-flash",
        messages: [{ role: "user", content }],
        translation_options: {
          source_lang: "auto",
          target_lang: targetLanguage,
          domains:
            "Short-form social video subtitles. Preserve every XML tag and id attribute exactly. Translate only the text inside each rt-segment element.",
        },
      }),
      signal: AbortSignal.timeout(TRANSLATION_TIMEOUT_MS),
    });
  } catch {
    throw new TranslationError("Could not reach the translation service. Please try again.", 503);
  }

  const body = (await response.json().catch(() => null)) as QwenMtResponse | null;
  const output = body?.choices?.[0]?.message?.content?.trim();
  if (!response.ok || !output) {
    const detail = body?.error?.message || body?.message;
    throw new TranslationError(
      detail ? `Translation service rejected the request: ${detail}` : "Translation service returned no text.",
      response.status === 429 ? 429 : 503,
    );
  }
  return output;
}

async function translateChunk(
  env: AppEnv,
  chunk: IndexedSegment[],
  targetLanguage: TranslationLanguage,
  fetcher: Fetcher,
): Promise<Map<number, string>> {
  const tagged = [
    "<rt-segments>",
    ...chunk.map(
      (segment) =>
        `<rt-segment id="${segment.sourceIndex}">${escapeXml(segment.text)}</rt-segment>`,
    ),
    "</rt-segments>",
  ].join("\n");
  const output = await requestTranslation(env, tagged, targetLanguage, fetcher);
  const parsed = parseTaggedTranslations(output);
  if (chunk.every((segment) => parsed.get(segment.sourceIndex)?.trim())) return parsed;

  // Format preservation occasionally fails on slang-heavy clips. Fall back to
  // four concurrent single-segment requests so alignment stays truthful.
  const recovered = new Map<number, string>();
  for (let offset = 0; offset < chunk.length; offset += 4) {
    const slice = chunk.slice(offset, offset + 4);
    const values = await Promise.all(
      slice.map(async (segment) => ({
        index: segment.sourceIndex,
        text: await requestTranslation(env, segment.text, targetLanguage, fetcher),
      })),
    );
    values.forEach((value) => recovered.set(value.index, value.text.trim()));
  }
  return recovered;
}

export async function translateSegments(
  env: AppEnv,
  segments: Segment[],
  targetLanguage: TranslationLanguage,
  fetcher: Fetcher = fetch,
): Promise<TranslatedSegment[]> {
  const translations = new Map<number, string>();
  for (const chunk of chunkSegments(segments)) {
    const translated = await translateChunk(env, chunk, targetLanguage, fetcher);
    translated.forEach((text, index) => translations.set(index, text));
  }

  return segments.map((segment, index) => {
    const translatedText = translations.get(index)?.trim();
    if (!translatedText) {
      throw new TranslationError("Translation finished but a subtitle segment was missing.", 502);
    }
    return {
      ...segment,
      sourceText: segment.text,
      translatedText,
    };
  });
}
