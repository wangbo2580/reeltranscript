# ReelTranscript resolver routing repair — 2026-09-14

## Production diagnosis

Read-only D1 evidence for 2026-09-07 through 2026-09-13 showed that the previously reported `26 / 51 = 51.0%` resolver rate mixed provider attempts with user-level outcomes. A TikTok request can attempt TikWM and then RapidAPI, so summing provider attempts double-counts fallback requests.

- TikWM TikTok resolver: 21 attempts / 2 successes (`9.5%`).
- RapidAPI TikTok resolver: 19 attempts / 18 successes (`94.7%`).
- User-level TikTok resolver outcomes after quota gates: 21 attempts / 20 successes (`95.2%`).
- TikTok submissions before resolver: 24 total; 3 were rejected by the anonymous daily limit, 20 resolved, and 1 produced a source-unavailable result.
- Current RapidAPI billing-period usage: 94 / 6,000 recorded attempts (`1.6%`).

The primary production defect was therefore routing quality and latency, not a 51% TikTok user-level resolver failure rate. Users were sent through a provider that failed most attempts before reaching the reliable paid fallback.

## Repair

- Use RapidAPI as the TikTok primary resolver while the shared monthly budget is below the existing 80% protection threshold.
- Use TikWM as the no-cost fallback when RapidAPI is temporarily unavailable.
- Once the threshold is reached, shed TikTok RapidAPI usage and use TikWM alone so the remaining paid budget is protected for platforms without a free resolver.
- Add a 12-second RapidAPI timeout.
- Classify upstream 408/425/429/5xx as retryable 503 errors and definitive unavailable/unsupported responses as 422 errors.
- When both routes fail, return a definitive source error in preference to a generic temporary-provider error.
- Rename the internal budget flag and threshold constant so they describe TikTok RapidAPI use rather than the previous fallback-only architecture.

## Protected boundaries

- No price, entitlement, monthly allowance, D1 schema, Creem product, ASR provider, or public API contract changed.
- Failed jobs continue to refund reserved job and minute allowance.
- Instagram remains outside the sitemap/indexing launch gate.

## Verification

- Focused TypeScript: PASS
- Focused resolver tests: 8/8 PASS
- ESLint: PASS
- Full check: TypeScript PASS, ESLint PASS, Node 58/58 PASS, Vitest 71/71 PASS, Next.js 40/40-page production build PASS
- Production deploy: Cloudflare Worker version `83900efa-30b6-496b-8e48-ac9c4a303ece`
- Production canary: PASS — public TikTok sample returned HTTP 200 via `provider=rapidapi`, 55.8 seconds, 1,007 transcript characters, and 18 timestamp segments; Cloudflare tail confirmed the RapidAPI primary route.

Terminal state: `PRODUCTION_VERIFIED` at commit `077f63a`.
