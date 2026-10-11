# Translation and checkout recovery fix — 2026-10-11

Status: `LOCAL_VERIFIED / NOT_DEPLOYED / REAL_PAYMENT_NOT_TESTED`

## Scope

- Record translation failures that occur before the provider call (invalid segments, unsupported language, size, daily/rate limits, and exhausted credit translation), with the same attribution as completed translations.
- Keep the source transcript in the browser after a retryable translation failure; allow translator-page users to retry translation without another ASR call.
- For a free translation limit, offer the existing Pro checkout and save a short-lived workflow hint. After confirmed payment, return to the source video and rerun the workflow. The transcript itself is not preserved across checkout.
- Pass the Creem checkout ID in the success URL and save a plan-bound browser fallback hint. Neither hint grants entitlement. The success page requires the authenticated server to reconcile that exact checkout and product before claiming payment success. Existing webhook and server-owned order/entitlement checks remain authoritative.

## Local verification

- `npm.cmd run lint` — PASS.
- `npm.cmd test` — PASS (85 Node tests; 100 Vitest tests across 18 files).
- `npm.cmd run build` — PASS (55 static pages; existing middleware deprecation warning only).
- `npm.cmd run typecheck` — PASS when run after build. A simultaneous build/typecheck produced transient `.next/types` missing-file errors; serial rerun passed.
- `git diff --check` — PASS (Git only reports line-ending normalization warnings).

## Release and evidence boundary

This change has not been committed, pushed, deployed, or exercised with a real Creem checkout. Before marking production fixed, deploy the code and have the owner run a controlled payment test for both monthly subscription and the one-time credit pack. Verify checkout return, server reconciliation, entitlement/credit balance, same-video task resume, and funnel events. Do not infer payment success from the browser redirect alone.
