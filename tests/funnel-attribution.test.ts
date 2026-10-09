import assert from "node:assert/strict";
import test from "node:test";
import {
  landingFamilyFromPath,
  parseFunnelAttribution,
  parseFunnelAttributionHeader,
  serializeFunnelAttribution,
  sourceClassFromEntry,
} from "../src/lib/funnel-attribution";

test("maps product paths into a bounded landing family", () => {
  assert.equal(landingFamilyFromPath("/"), "home");
  assert.equal(landingFamilyFromPath("/tiktok-script-extractor"), "script_extractor");
  assert.equal(landingFamilyFromPath("/translate-tiktok-video-to-english"), "translator");
  assert.equal(landingFamilyFromPath("/tools/audio-extractor"), "audio_extractor");
  assert.equal(landingFamilyFromPath("/some-new-page"), "other");
});

test("accepts only closed attribution dimensions", () => {
  assert.deepEqual(
    parseFunnelAttribution({
      trafficClass: "release_qa",
      sourceClass: "chatgpt",
      landingFamily: "batch",
    }),
    { trafficClass: "release_qa", sourceClass: "chatgpt", landingFamily: "batch" },
  );
  assert.deepEqual(
    parseFunnelAttribution({
      trafficClass: "google?q=secret",
      sourceClass: "free form",
      landingFamily: "free form",
    }),
    { trafficClass: "natural", sourceClass: "direct", landingFamily: "other" },
  );
});

test("collapses first-touch sources into privacy-safe channel classes", () => {
  assert.equal(sourceClassFromEntry("chatgpt.com", "referral"), "chatgpt");
  assert.equal(sourceClassFromEntry("google", "organic"), "google");
  assert.equal(sourceClassFromEntry("bing.com", "organic"), "bing");
  assert.equal(sourceClassFromEntry("direct", "none"), "direct");
  assert.equal(sourceClassFromEntry("newsletter.example", "referral"), "referral");
});

test("checkout attribution header round-trips only closed dimensions", () => {
  const value = { trafficClass: "release_qa", sourceClass: "chatgpt", landingFamily: "batch" } as const;
  assert.deepEqual(parseFunnelAttributionHeader(serializeFunnelAttribution(value)), value);
  assert.deepEqual(parseFunnelAttributionHeader("natural.google.home.extra"), {
    trafficClass: "natural",
    sourceClass: "direct",
    landingFamily: "other",
  });
  assert.deepEqual(parseFunnelAttributionHeader("natural.free-form./secret"), {
    trafficClass: "natural",
    sourceClass: "direct",
    landingFamily: "other",
  });
});
