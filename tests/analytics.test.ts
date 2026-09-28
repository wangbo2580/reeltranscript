import assert from "node:assert/strict";
import test from "node:test";
import {
  ensureGoogleTagQueue,
  failureCategory,
  safePagePath,
  trafficClassFromSearch,
} from "../src/lib/analytics";

test("analytics failure categories never expose raw source data", () => {
  assert.equal(failureCategory("Too many requests", 429), "rate_limit");
  assert.equal(failureCategory("Private video", 400), "invalid_source");
  assert.equal(failureCategory("Upload too large", 413), "size_or_duration");
  assert.equal(failureCategory("Internal error", 503), "provider_or_server");
  assert.equal(
    failureCategory("A checkout is already ready for payment.", 409),
    "checkout_in_progress",
  );
});

test("analytics page dimension excludes query parameters and checkout identifiers", () => {
  assert.equal(
    safePagePath({ pathname: "/pro/success" }),
    "/pro/success",
  );
});

test("traffic classification only accepts controlled release and synthetic flags", () => {
  assert.equal(trafficClassFromSearch(""), "natural");
  assert.equal(trafficClassFromSearch("?utm_source=google"), "natural");
  assert.equal(trafficClassFromSearch("?rt_traffic=release_qa"), "release_qa");
  assert.equal(trafficClassFromSearch("?rt_traffic=synthetic"), "synthetic");
  assert.equal(trafficClassFromSearch("?rt_traffic=bot"), "natural");
});

test("GA4 queue preserves the arguments-object command contract", () => {
  const target: {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  } = {};

  ensureGoogleTagQueue(target);
  target.gtag?.("event", "transcription_completed", { outcome: "succeeded" });

  assert.equal(target.dataLayer?.length, 1);
  const command = target.dataLayer?.[0] as IArguments;
  assert.equal(Object.prototype.toString.call(command), "[object Arguments]");
  assert.deepEqual(Array.from(command), [
    "event",
    "transcription_completed",
    { outcome: "succeeded" },
  ]);
});
