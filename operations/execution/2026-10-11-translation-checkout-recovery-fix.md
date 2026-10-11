# Translation and checkout recovery fix — 2026-10-11

Status: `LOCAL_VERIFIED / PRODUCTION_DEPLOYED / PUBLIC_SMOKE_PASSED / AUTHENTICATED_PAYMENT_E2E_NOT_TESTED`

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

Code and tests were committed as `c44fcf0` and pushed to `origin/main` and the working branch. Cloudflare direct deploy created Worker version `73c10599-71be-4895-8af5-5f0e83f5dba0`. A second Wrangler-origin version `8659192c-a6bd-44ba-a0cf-f9837f1a7685` appeared 12 seconds later and was serving older frontend bundles; its trigger was not established. The intended `73c10599` version was explicitly redeployed at 100% traffic. A cache-busted public read then showed the new homepage bundle `page-959759efcfbbb7b9.js`, the new success-page bundle `page-0c9413fc97dd834f.js`, and HTTP 200 for the new asset. Public `/`, `/tiktok-translator`, and `/account` returned 200. Anonymous Checkout and Reconcile, plus unsigned Webhook, returned 401. The production Worker still had the required encrypted secret *names* bound; no values were read.

No authenticated Checkout was created for this release, no real charge was attempted, and the browser return / server reconciliation / credit balance / workflow resume path remains unverified in production. The owner should run a controlled payment test for both monthly subscription and the one-time credit pack, then verify checkout return, entitlement/credit balance, same-video task resume, and funnel events. Do not infer payment success from the browser redirect alone. Check Cloudflare deployments if another version appears after `73c10599`; the source of the conflicting upload remains unknown.
