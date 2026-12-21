import { mayMeasurePath, setOptionalAnalytics } from "../src/lib/consent";
import assert from "node:assert/strict";
import test from "node:test";
import {
  ensureGoogleTagQueue,
  failureCategory,
  KEY_CONVERSION_EVENTS,
  keyConversionFor,
  safePagePath,
  trafficClassFromSearch,
  trackEvent,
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
  assert.equal(safePagePath({ pathname: "/pro/success" }), "/pro/success");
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

test("key conversion event names follow the GA4 contract", () => {
  assert.deepEqual(KEY_CONVERSION_EVENTS, {
    submitTranscribe: "submit_transcribe",
    transcribeSuccess: "transcribe_success",
    resultCopyOrDownload: "result_copy_or_download",
  });
  assert.equal(keyConversionFor("transcript_submit"), "submit_transcribe");
  assert.equal(
    keyConversionFor("transcription_completed"),
    "transcribe_success",
  );
  assert.equal(keyConversionFor("result_copy"), "result_copy_or_download");
  assert.equal(keyConversionFor("result_download"), "result_copy_or_download");
  assert.equal(keyConversionFor("faq_open"), undefined);
});

test("each tool action mirrors onto exactly one canonical GA4 key event", () => {
  const windowTarget: {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  } = {};
  const globalWithWindow = globalThis as unknown as { window?: unknown };
  const previousWindow = globalWithWindow.window;
  globalWithWindow.window = windowTarget;
  try {
    ensureGoogleTagQueue(windowTarget);
    setOptionalAnalytics(false);
    trackEvent("before_choice");
    assert.equal(windowTarget.dataLayer?.length, 0);
    setOptionalAnalytics(true);
    trackEvent("transcript_submit", { outcome: "started" });
    trackEvent("result_download", { format: "txt" });
    trackEvent("faq_open", { question: "q" });

    const commands = (windowTarget.dataLayer ?? []).map((entry) =>
      Array.from(entry as IArguments),
    );
    assert.deepEqual(commands, [
      ["event", "transcript_submit", { outcome: "started" }],
      ["event", "submit_transcribe", { outcome: "started" }],
      ["event", "result_download", { format: "txt" }],
      ["event", "result_copy_or_download", { format: "txt" }],
      ["event", "faq_open", { question: "q" }],
    ]);
  } finally {
    setOptionalAnalytics(false);
    globalWithWindow.window = previousWindow;
  }
});

test("analytics stays off on private link and infrastructure paths", () => {
  for (const path of [
    "/share/opaque",
    "/files/a",
    "/api/auth",
    "/admin",
    "/share",
  ]) {
    assert.equal(mayMeasurePath(path), false);
  }
  assert.equal(mayMeasurePath("/privacy"), true);
});
