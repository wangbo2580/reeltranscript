import assert from "node:assert/strict";
import test from "node:test";
import { failureCategory, safePagePath } from "../src/lib/analytics";

test("analytics failure categories never expose raw source data", () => {
  assert.equal(failureCategory("Too many requests", 429), "rate_limit");
  assert.equal(failureCategory("Private video", 400), "invalid_source");
  assert.equal(failureCategory("Upload too large", 413), "size_or_duration");
  assert.equal(failureCategory("Internal error", 503), "provider_or_server");
});

test("analytics page dimension excludes query parameters and checkout identifiers", () => {
  assert.equal(
    safePagePath({ pathname: "/pro/success" }),
    "/pro/success",
  );
});
