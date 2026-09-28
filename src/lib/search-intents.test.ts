import { describe, expect, it } from "vitest";
import { SEARCH_INTENTS } from "@/lib/search-intents";

describe("search intent ownership", () => {
  it("assigns every core query to exactly one owner", () => {
    const claims = Object.values(SEARCH_INTENTS).flatMap((intent) =>
      intent.queries.map((query) => ({ query, owner: intent.owner })),
    );
    const uniqueQueries = new Set(claims.map(({ query }) => query));

    expect(uniqueQueries.size).toBe(claims.length);
    expect(claims.every(({ owner }) => owner.startsWith("/"))).toBe(true);
  });

  it("keeps transcript and script-extraction demand on different pages", () => {
    expect(SEARCH_INTENTS.transcriptGenerator.owner).toBe("/");
    expect(SEARCH_INTENTS.scriptExtractor.owner).toBe("/tiktok-script-extractor");
    expect(SEARCH_INTENTS.transcriptGenerator.owner).not.toBe(
      SEARCH_INTENTS.scriptExtractor.owner,
    );
  });

  it("gives every new acquisition cluster one explicit canonical owner", () => {
    expect(SEARCH_INTENTS.translateToEnglish.owner).toBe(
      "/translate-tiktok-video-to-english",
    );
    expect(SEARCH_INTENTS.translateFromRussian.owner).toBe(
      "/translate-tiktok-from-russian",
    );
    expect(SEARCH_INTENTS.timestampedTranscript.owner).toBe(
      "/tiktok-transcript-with-timestamps",
    );
    expect(SEARCH_INTENTS.transcriptAlternatives.owner).toBe(
      "/tiktok-transcript-generator-alternatives",
    );
    expect(SEARCH_INTENTS.transcriptApi.owner).toBe("/tiktok-transcript-api");

    const owners = Object.values(SEARCH_INTENTS).map((intent) => intent.owner);
    expect(new Set(owners).size).toBe(owners.length);
  });
});
