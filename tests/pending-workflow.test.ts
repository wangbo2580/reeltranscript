import assert from "node:assert/strict";
import test from "node:test";
import {
  canResumePaidSingleWorkflow,
  parsePendingWorkflow,
  pendingWorkflowResumeHref,
  PENDING_WORKFLOW_TTL_MS,
} from "../src/lib/pending-workflow";

test("single-video checkout recovery accepts confirmed minute credits as well as Pro", () => {
  assert.equal(canResumePaidSingleWorkflow("pro", 0), true);
  assert.equal(canResumePaidSingleWorkflow("free", 200), true);
  assert.equal(canResumePaidSingleWorkflow("free", 0), false);
  assert.equal(canResumePaidSingleWorkflow(undefined, Number.NaN), false);
});

test("accepts a fresh single-video workflow bound to the expected local path", () => {
  const now = Date.now();
  const raw = JSON.stringify({
    version: 1,
    createdAt: now,
    kind: "single",
    returnPath: "/tiktok-translator",
    sourceUrl: "https://www.tiktok.com/@creator/video/123",
    failureReason: "daily_limit",
  });
  const value = parsePendingWorkflow(raw, "/tiktok-translator", now);
  assert.ok(value);
  assert.equal(value?.kind, "single");
  assert.equal(
    value ? pendingWorkflowResumeHref(value) : null,
    "/tiktok-translator?resume_workflow=single#transcript-tool",
  );
});

test("rejects expired, cross-path, external-path and malformed workflow drafts", () => {
  const now = Date.now();
  const base = {
    version: 1,
    createdAt: now,
    kind: "single",
    returnPath: "/",
    sourceUrl: "https://www.tiktok.com/@creator/video/123",
    failureReason: "free_duration_limit",
  };
  assert.equal(parsePendingWorkflow(JSON.stringify(base), "/other", now), null);
  assert.equal(
    parsePendingWorkflow(
      JSON.stringify(base),
      "/",
      now + PENDING_WORKFLOW_TTL_MS + 1,
    ),
    null,
  );
  assert.equal(
    parsePendingWorkflow(JSON.stringify({ ...base, returnPath: "//evil.example" }), undefined, now),
    null,
  );
  assert.equal(
    parsePendingWorkflow(JSON.stringify({ ...base, sourceUrl: "javascript:alert(1)" }), undefined, now),
    null,
  );
});

test("batch recovery carries only the local return path and bounded reason", () => {
  const now = Date.now();
  const raw = JSON.stringify({
    version: 1,
    createdAt: now,
    kind: "batch",
    returnPath: "/batch",
    failureReason: "daily_limit",
  });
  const value = parsePendingWorkflow(raw, "/batch", now);
  assert.ok(value);
  assert.equal(value ? pendingWorkflowResumeHref(value) : null, "/batch?resume_workflow=batch#batch-workspace");
});
