# Research pack and ASR diagnostics production release — 2026-09-06

Status: PRODUCTION_DEPLOYED / HTTP_ASSET_SMOKE_PASS / BROWSER_INTERACTION_PARTIAL.

## Release identity

- Product source commit: 79b62629a90953124e21c6e52ca9793afe43fa56.
- Pushed atomically to origin/main and origin/agent/reeltranscript-p0-p1-funnel-workflow using fast-forward updates, no force push.
- Cloudflare Worker: reeltranscript.
- Deployed version: cbc43ee5-f488-494f-aa38-ad1660ef584a.
- Previous production version recorded for rollback: 0a1a6689-7e73-4f39-9030-539b1376e190.
- Domains: reeltranscript.com and www.reeltranscript.com.

## Included scope

Safe ASR failure classifications and references, empty-result rejection, request timeouts, preserved failure-quota refund flow; corrected Free/Pro export copy; client-local source-linked research packs for single-link and batch results; isolated fictional three-script walkthrough. Sixteen explicitly staged files included. Unrelated distribution, plan, status and tracker files remain untracked and untouched.

Prices, paid entitlements, Creem products, model configuration and database schema unchanged. No migrations, secret writes, customer content replay, paid model calls, checkout creation, community posting or recurring monitoring performed.

## Verification

- Fresh npm run check: PASS. TypeScript, ESLint, 48 Node tests, 71 Vitest tests and Next production build passed.
- OpenNext Cloudflare build/deploy: PASS. Existing Windows compatibility and Next middleware-deprecation warnings remain.
- Local missing-secrets warning did not remove remote bindings: wrangler secret list confirmed all nine required secret names plus existing feedback-admin configuration; no secret values read or printed. Presence does not independently prove every provider credential's validity.
- Production homepage, /batch and /tiktok-script-extractor: HTTP 200. Homepage contains corrected Free/Pro copy; /batch contains the new example and explicit fictional-demo boundary.
- All referenced Next script assets on /batch returned 200. Shared chunk 6918-a7b676fc650b1dbc.js contains research_pack_copied and the clipboard fallback. Initial verifier incorrectly expected this shared code inside the route-only chunk; corrected the check to inspect referenced shared chunks and passed. This was a verification assumption, not a product failure.
- /api/auth/me: HTTP 200, anonymous state. /api/usage: HTTP 200, free daily limit remains 3.
- Empty JSON POST to /api/transcribe: expected HTTP 400 before auth/quota/provider work; no generation consumed.

## Boundaries

This record supersedes NOT_DEPLOYED / NOT_COMMITTED in the two earlier local-verification records for the included source revision. It does not claim conversion or retention improvement.

Clipboard success/denial interactions, narrow-screen layout and a real paid-user end-to-end session remain unverified in the browser. Do not confuse deployed assets and HTTP smoke with full browser or provider acceptance. The earlier plain Next local auth failure was a missing Cloudflare runtime context, not reproduced by the anonymous production auth check.

Acquisition remains user-owned. No automated observation enabled. A documentation-only receipt commit after this source release does not require another Worker deployment.
