# First production payment retention hotfix — 2026-09-03

## Outcome

- Status: `PRODUCTION_VERIFIED / PROTECT_AND_EXPAND`
- Commit: `ada679e`
- Cloudflare Worker version: `b51ffdf0-c60d-4556-a7d0-60b9800b24d7`
- Release scope: checkout amount/currency capture, failure-quota message, refund-state hardening only.
- Explicitly excluded: local positioning changes, translator, subtitle downloader, and the wider P0/P1 package.

## Customer-rights verification

- The sole production subscription remains active and is not scheduled to cancel.
- Current entitlement remains monthly Pro; plan price, limits, duration cap, and period end were not changed.
- Failed resolver/transcription requests return their reserved job and minute allowance.
- A production failure-path smoke test returned the new quota-preservation message and left usage unchanged.

## Billing audit repair

- `checkout.completed` and checkout reconciliation now persist Creem order amount in minor units and normalized three-letter currency.
- The one existing production order with null financial fields was backfilled to `800 USD` using an exact guarded match; one row changed.
- Tax remains Creem's merchant-of-record record. The local order amount reflects the `$8.00` product amount, not the `$0.78` tax.

## Verification

- Clean isolated release tree: typecheck, ESLint, 36 Node tests, 37 Vitest tests, and 28-page Next.js production build passed.
- Production: homepage 200, usage API 200, invalid transcribe input 400, invalid webhook signature 401.
- Production D1 after deploy: order complete with `800 USD`; subscription active, monthly, no scheduled cancellation.

## Operating change

- Withdraw `PAID_INTENT_NOT_ESTABLISHED`; use `FIRST_PROD_PAYMENT_VERIFIED / RETENTION_NOT_ESTABLISHED`.
- Freeze current pricing and paid entitlements for the first billing period.
- Continue evidence-backed inner pages, keyword coverage, and additive functions in parallel with retention work; one payment is not a reason to stop product growth.
- Require existing paid-flow regression for every release. Provider-backed additions must be isolated and canaried before public indexing or pricing promises.
