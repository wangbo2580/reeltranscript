import assert from "node:assert/strict";
import test from "node:test";
import {
  buildKeyConversionEvent,
  ensureGoogleTagQueue,
  failureCategory,
  KEY_CONVERSION_EVENT,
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

test("key conversion event names follow the GA4 tool-funnel contract", () => {
  assert.deepEqual(KEY_CONVERSION_EVENT, {
    submitTranscribe: "submit_transcribe",
    transcribeSuccess: "transcribe_success",
    resultCopyOrDownload: "result_copy_or_download",
  });

  const names = Object.values(KEY_CONVERSION_EVENT);
  assert.equal(new Set(names).size, names.length);
  for (const name of names) {
    assert.match(name, /^[a-z][a-z0-9_]*$/);
    assert.ok(name.length > 0 && name.length <= 40);
  }
});

test("key conversion events build the shared tool_funnel contract with caller props", () => {
  const submit = buildKeyConversionEvent(KEY_CONVERSION_EVENT.submitTranscribe, {
    platform: "tiktok",
    surface: "hero",
    workflow_mode: "single",
    outcome: "started",
  });
  assert.equal(submit.name, "submit_transcribe");
  assert.deepEqual(submit.props, {
    event_category: "tool_funnel",
    platform: "tiktok",
    surface: "hero",
    workflow_mode: "single",
    outcome: "started",
  });

  const download = buildKeyConversionEvent(KEY_CONVERSION_EVENT.resultCopyOrDownload, {
    action: "download",
    format: "srt",
    result_type: "transcript_subtitle",
  });
  assert.equal(download.name, "result_copy_or_download");
  assert.equal(download.props.action, "download");
  assert.equal(download.props.format, "srt");
  assert.equal(download.props.event_category, "tool_funnel");
});

test("key conversion events dispatch through the gtag command queue", () => {
  const target: {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  } = {};

  ensureGoogleTagQueue(target);
  const event = buildKeyConversionEvent(KEY_CONVERSION_EVENT.transcribeSuccess, {
    platform: "tiktok",
    outcome: "succeeded",
  });
  target.gtag?.("event", event.name, event.props);

  assert.equal(target.dataLayer?.length, 1);
  const command = target.dataLayer?.[0] as IArguments;
  assert.deepEqual(Array.from(command), [
    "event",
    "transcribe_success",
    { event_category: "tool_funnel", platform: "tiktok", outcome: "succeeded" },
  ]);
});
