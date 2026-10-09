# ReelTranscript commercial funnel recovery — 2026-10-09

## Decision and scope

- Business model: `PAID_TOOL`; the traffic-site 500 daily UV gate does not apply.
- Trigger: current 7-day failures rose to 36; quota/duration gates caused 21 of them, while a new production monthly checkout remained open without a provider payment or structured abandonment reason.
- Goal: make a real limit failure recoverable, preserve the original task through secure checkout, measure the privacy-safe source/landing path to checkout, and separate resolver/provider failure causes.
- Paid contract stays frozen: `$8/month`, `$59/year`, 300 transcripts, 900 minutes, 60-minute item cap, 10-URL Batch, Library, and existing exports.
- This batch does not add pages, change sitemap/indexing, create a credit pack, alter Creem products, charge a card, submit an external form, or deploy production code.

## Implemented locally

1. **Limit/duration to value recovery**
   - Real Free daily-limit and Free duration responses expose only a bounded `upgradeEligible` flag.
   - Single-video flow stores the public source URL in current-tab `sessionStorage` for at most 24 hours, opens the existing monthly checkout, and retries that exact task only after server-confirmed Pro access.
   - Batch stops on the first upgrade-eligible gate, retains its existing local draft, and returns the user to the draft after payment. It deliberately does not auto-run the entire batch, avoiding duplicate paid work.
   - A paused Batch emits `batch_paused_for_upgrade`, never `batch_completed`.

2. **Commercial attribution without sensitive data**
   - New additive migration `0009_attributed_commercial_funnel.sql` adds bounded `traffic_class`, `source_class`, and `landing_family` fields to local orders and creates `operational_funnel_attributed`.
   - The server continues writing the existing `operational_funnel` and also writes the attributed aggregate. No URL, query, transcript, email, user ID, raw referrer, checkout URL, or free-form error is added.
   - Checkout JSON accepts only the monthly/annual plan key. The non-authoritative metric context travels in one allowlisted, closed-value first-party header and cannot select a product, price, entitlement, customer, or return URL.
   - Checkout request, create, resume, and failure events retain the order's original bounded attribution.

3. **Actionable safe failure reasons**
   - Resolver failures distinguish rate limit, network, HTTP unavailability, missing configuration, quota exhaustion, invalid provider response, unavailable source, and invalid source.
   - Post-ASR duration failures distinguish Free limit, hard limit, and unknown duration.
   - Provider ASR subcodes remain bounded and unchanged.

4. **Current checkout recovery and abandonment reason**
   - A same-tab return from Creem triggers one authenticated read-only refresh of the most recent pending checkout.
   - Completed state can reconcile only through the existing server-bound user/request/plan/product/mode checks; expired state closes only the matching local pending order.
   - A still-open checkout can be resumed or assigned one closed-enum abandonment reason. Local engagement can be marked abandoned without changing provider payment authority.

## Security and payment invariants

- Browser redirects, local storage, analytics values, abandonment feedback, and pending/open state never grant Pro.
- Existing signed webhook or authenticated completed-checkout reconciliation remains the only entitlement path.
- Existing Creem request ID, metadata, raw-body HMAC verification, product mapping, webhook idempotency, subscription state, billing portal, and customer ownership checks remain in place.
- No secret, cookie, token, customer PII, checkout ID, or payment detail is recorded in this document.

## Local verification

- Full local migration chain `0001` through `0009`: PASS on fresh isolated D1 state.
- TypeScript: PASS.
- ESLint: PASS.
- Node tests: 75/75 PASS.
- Vitest: 77/77 PASS across 13 files.
- Next.js production build: PASS; 55/55 static pages generated. Existing non-blocking warning remains for the deprecated `middleware` file convention.
- `git diff --check`: PASS; only line-ending conversion notices from the existing Windows checkout were printed.
- Production checkout, card entry, webhook, remote D1 migration, and deployment: NOT RUN.

## Required production release order

1. Read-only backup/count production billing and funnel rows; list remote migrations.
2. Apply additive remote D1 migration `0009_attributed_commercial_funnel.sql` **before** the application release. The new checkout query depends on the added order columns.
3. Deploy the exact reviewed commit from a clean worktree.
4. Verify public pages and `/api/usage`; verify unauthenticated checkout/abandonment routes and unsigned webhook still return 401.
5. Confirm the existing paid contract, historical completed order, and provider subscription state are unchanged.
6. With an explicitly authorized signed-in no-charge session, test create/resume/return without entering card details. Do not generate a synthetic production payment.
7. Query both funnel tables and verify attributed events contain only the three closed dimensions.

## Rollback

- Roll back only the Worker if checkout creation, task return, or metrics writes regress.
- Migration 0009 is additive; leave its columns/table in place during application rollback. Do not destructively rebuild production billing tables.
- The old `operational_funnel` remains intact for report compatibility.

## Current terminal state

`LOCAL_VERIFIED / REMOTE_MIGRATION_PENDING / NOT_COMMITTED / NOT_DEPLOYED`
