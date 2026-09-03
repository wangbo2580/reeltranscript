import { describe, expect, it, vi } from "vitest";
import type { AppEnv } from "@/server/env";
import {
  chunkSegments,
  parseTaggedTranslations,
  translateSegments,
  translationEndpoint,
} from "@/server/translate";

const env = {
  ALIYUN_ASR_API_KEY: "test-key",
  FUNASR_BASE_URL: "https://dashscope-intl.aliyuncs.com",
  TRANSLATION_MODEL: "qwen-mt-flash",
} as AppEnv;

describe("Qwen-MT translation", () => {
  it("builds the compatible endpoint and parses tagged output", () => {
    expect(translationEndpoint(`${env.FUNASR_BASE_URL}/`)).toBe(
      "https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions",
    );
    expect(
      parseTaggedTranslations('<rt-segment id="0">Hello &amp; welcome</rt-segment>').get(0),
    ).toBe("Hello & welcome");
  });

  it("keeps chunks bounded", () => {
    const chunks = chunkSegments(
      Array.from({ length: 25 }, (_, index) => ({ start: index, end: index + 1, text: "word" })),
    );
    expect(chunks).toHaveLength(2);
  });

  it("returns source-aligned translated segments", async () => {
    const fetcher = vi.fn(async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content:
                  '<rt-segments><rt-segment id="0">Hello</rt-segment><rt-segment id="1">World</rt-segment></rt-segments>',
              },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    ) as typeof fetch;

    const result = await translateSegments(
      env,
      [
        { start: 0, end: 1, text: "Hola" },
        { start: 1, end: 2, text: "Mundo" },
      ],
      "English",
      fetcher,
    );

    expect(result.map((segment) => segment.translatedText)).toEqual(["Hello", "World"]);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
