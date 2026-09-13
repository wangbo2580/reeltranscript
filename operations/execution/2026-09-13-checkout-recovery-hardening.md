# Creem checkout recovery hardening — 2026-09-13

## Integration manifest

| Field | Value |
|---|---|
| Store approval evidence | ReelTranscript production Store is live; first real production subscription verified 2026-09-03 |
| Site origin | `https://reeltranscript.com` |
| Success / webhook / account paths | `/pro/success` / `/api/webhooks/creem` / `/account` |
| Checkout / recovery paths | `/api/checkout/creem` / `/api/billing/abandonment` |
| Auth provider | Google OAuth with signed HTTP-only session cookie |
| Database and migration | Cloudflare D1 `reeltranscript`; additive migration `0008_checkout_recovery.sql` |
| Plan keys and entitlements | `monthly`: $8, 300 transcripts + 900 minutes; `annual`: $59, same monthly usage contract; server-selected mapping only |
| Test product IDs | Existing verified Test configuration; no Test IDs changed in this batch |
| Production product IDs | Monthly `prod_7400EzkPi2zSlWGMRN8G0g`; Annual `prod_4cEhCfn3mKkTLtpzM93gOk` |
| Test status | Existing Creem Test checkout/webhook/entitlement flow previously verified; this batch adds automated recovery security tests and an isolated full-migration test |
| Production deployment/version | Commit `eb0c811`; Cloudflare Worker version `cd4d0aad-2edc-4d4f-89fb-8a32194230d2` |
| First real payment status | `FIRST_REAL_PAYMENT_VERIFIED` on 2026-09-03; this proves one successful payment only |

No API key, webhook secret, customer identity, checkout ID, or payment details are recorded here.

## Scope and invariants

- Reopen a server-created Creem checkout instead of issuing a 409 for a recent/pending attempt.
- Retrieve an old checkout URL through the authenticated Creem API when legacy rows do not yet contain it.
- Bind recovery to the same local user, request ID, plan, product, mode, and provider checkout ID.
- Keep provider payment state in `orders.status`; track user disengagement separately in `checkout_engagement_status`.
- Never grant Pro from a redirect, pending/abandoned status, stored URL, or reason response. Only the existing signed webhook or authenticated completed-checkout reconcile path can grant access.
- Avoid duplicate local orders with a conditional insert; if a provider checkout is still pending/processing, resume it. Create a new checkout only after Creem reports the prior one expired or the local pre-provider reservation failed safely.
- Store only a closed abandonment-reason enum. Do not collect card details or free-form payment explanations.
- Do not enable Creem abandoned-cart email recovery in this batch.

## Local verification

- `npm run typecheck`: PASS.
- `npm run lint`: PASS.
- Node tests: 52/52 PASS, including user/request/plan/product/mode binding, closed reason enum, conditional reservation, and owner-bound feedback writes.
- Vitest: 71/71 PASS.
- Next.js production build: 30/30 routes PASS; `/api/billing/abandonment` is dynamic.
- Fresh isolated D1 state: migrations `0001` through `0008` PASS; all seven recovery columns verified in `orders`; temporary state removed.
- Browser: homepage and private feedback preview render; tax notice and reason summary visible; unauthenticated recovery endpoint returns 401; no framework overlay or console error. Existing unrelated Next Image `sizes` warning remains.

## Production sequence

1. Back up/read-only count production billing rows and list pending migrations.
2. Apply only additive migration `0008_checkout_recovery.sql`.
3. Deploy the exact reviewed commit from an isolated clean worktree.
4. Verify public Pricing/tax/refund copy and unauthenticated 401 behavior.
5. Verify the existing paid subscription remains active and unchanged.
6. Use an authenticated no-charge account to confirm a checkout can be created and immediately resumed without creating a second local order; do not enter payment details.
7. Confirm unsigned webhook rejection and check logs for 5xx/PII.

## Production verification

- Remote D1 migration `0008_checkout_recovery.sql`: PASS; no migrations remain and all seven recovery columns are present.
- Billing-state integrity: PASS; the existing real monthly subscription remains `active`. Migration changed no provider payment status.
- Cloudflare deployment: PASS from clean detached worktree at commit `eb0c811`; Worker version `cd4d0aad-2edc-4d4f-89fb-8a32194230d2` serves both custom domains.
- Production secrets: required secret names remain bound in Cloudflare; no secret value was read or recorded.
- Public page: 200; tax and Refund Policy disclosure visible; no browser console error or Next.js error overlay.
- Private recovery endpoint: unauthenticated GET returns 401 with `private, no-store` and `noindex` headers.
- Checkout endpoint: unauthenticated POST returns JSON 401 without creating an order or provider checkout.
- Webhook endpoint: unsigned POST returns 401 `invalid signature` and changes no billing state.
- Authenticated no-charge provider recovery smoke: `NOT_RUN` because no dedicated production test account was available and creating a synthetic Creem checkout would pollute live customer/funnel data. The same flow passed local server, migration, binding, and browser tests.
- `wrangler deployments list` returned a transient connectivity error twice after deployment; the deploy command itself returned success and a version ID, the custom domain serves the new release, remote D1 and secret-list reads succeed.

## Rollback

- Roll back the Worker to the prior verified version if checkout creation, account entitlement, or webhook handling regresses.
- Migration `0008` is additive. Leave its nullable/defaulted columns in place during application rollback; do not destructively rebuild the production orders table.
- Existing payment/webhook entitlement logic remains the authority throughout rollback.

## Current terminal state

`PRODUCTION_DEPLOYED / PUBLIC_NO_CHARGE_SMOKE_VERIFIED / AUTHENTICATED_PROVIDER_RECOVERY_NOT_RUN`
