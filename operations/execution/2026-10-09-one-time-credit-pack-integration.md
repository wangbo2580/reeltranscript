# One-time credit pack integration

- Date: 2026-10-09
- Product: ReelTranscript
- Status: `PRODUCTION_DEPLOYED / TEST_CHECKOUT_AND_REFUND_VERIFIED / LIVE_CHARGE_UNTESTED`
- Billing provider: Creem
- Environments: Test first, then Production
- Creem Store: `AIwebtools` (verified in the signed-in merchant dashboard; both Test and Production catalogues contain ReelTranscript Pro Monthly and Annual)
- Store approval evidence: Production mode is available and contains the existing live ReelTranscript subscriptions; the dashboard support message states live payments were approved. This does not verify the new credit-pack product.
- Site origin: `https://reeltranscript.com`; success path: `/pro/success`; webhook path: `/api/webhooks/creem`; account path: `/account`
- Deployment/database: Cloudflare Workers with D1 `reeltranscript`; authenticated, user-bound orders and entitlements
- New pack checkout flag: product ID is fail-closed while `CREEM_PRODUCT_CREDITS` remains a pending placeholder. Existing subscription checkout remains unchanged.

## Current contract

- Existing subscriptions remain unchanged: `$8/month` and `$59/year`.
- Pro remains the recurring workflow plan: 300 transcripts and 900 transcription minutes per month, up to 60 minutes per item, plus Batch 10, Library, translation, and subtitle exports.

## Additive product

- Product key: `credits_200`
- Type: one-time purchase
- Price: `$4.99 USD`
- Entitlement: 200 transcription-minute credits, billed per started minute
- Expiry: 12 months after the signed successful checkout event
- Item limit: 60 minutes
- Included per credit-funded transcript: one translation and SRT/VTT export
- Excluded: Batch 10 and recurring Pro quota

## Safety and reconciliation

- The server chooses the Creem product from an allowlisted plan key; the client cannot submit a product ID or price.
- A local pending order is created before the provider checkout.
- Entitlement is granted only from a verified signed webhook or authenticated server-side reconciliation that matches request, user, product, and environment.
- The success redirect never grants credits.
- The provider order/request can grant the 200-minute lot only once.
- Failed transcription releases reserved credits; successful work consumes the authoritative rounded-up duration.
- A full refund or dispute disables the purchased lot and removes its unused credits. Used service is not silently re-created as spendable credit.
- No real customer charge is part of automated verification.

## Environment manifest

| Environment | API base | Product variable | Product ID | Webhook secret | Verification |
| --- | --- | --- | --- | --- | --- |
| Test | `https://test-api.creem.io` | `CREEM_PRODUCT_CREDITS` | `prod_6XZmYlwLScekbTLDm3A72q` | secret binding only | signed checkout, replay, refund verified |
| Production | `https://api.creem.io` | `CREEM_PRODUCT_CREDITS` | `prod_78MHNyVSNJQnH788lYqoJp` | existing secret binding | deployed; no real charge attempted |

Test checkout, browser return, signed webhook delivery, replay idempotency, unsigned rejection, and full refund were verified. Failure release is covered by automated credit-ledger tests, but a real transcription-provider failure was not induced in Test because the isolated Worker intentionally has no AI provider secrets. No live charge was attempted.

## Verification evidence

- `npm.cmd run check`: passed again on 2026-10-10 (TypeScript, ESLint, automated tests, production build). The only build warning is Next.js's existing middleware-to-proxy deprecation notice.
- Fresh local D1 state: migrations `0001` through `0010` replayed successfully in order.
- Before rollout, remote D1 inspection showed only `0010_credit_pack.sql` pending; the migration was subsequently applied.
- Creem setup helper: `npm.cmd run creem:setup-credit-product` lists before create and reuses an exact active match, preventing duplicate products.
- Current Cloudflare deployment has the existing Creem API and webhook secrets, but secret values are intentionally not retrievable.
- The earlier dashboard URL `https://app.creem.io/products` was incorrect: `app.creem.io` does not resolve. The current public site links to `https://www.creem.io/sign-in`. The earlier URL failure must not be treated as evidence of a Creem outage or solely an extension failure.
- On 2026-10-10, the local Chrome extension connection recovered. The signed-in `AIwebtools` Store was verified in both Test and Production modes. In each mode, the catalogue contains the existing `$8/month` and `$59/year` ReelTranscript products; no 200-minute one-time pack was present before setup.
- On 2026-10-10, created the `ReelTranscript 200-Minute Pack [TEST]` product in the `AIwebtools` Test catalogue. The dashboard showed an active one-time `$4.99` product with ID `prod_6XZmYlwLScekbTLDm3A72q`, tax added on top in the SaaS category, a canonical success URL, no cart-recovery emails, and no affiliate auto-enrolment.
- The Test dashboard has an older enabled `ReelTranscript Test Webhook` pointing to the production-origin webhook URL. It returned 401 for the test checkout. The isolated new Test webhook, not this old endpoint, supplied the successful proof. The older endpoint should be separately retired after confirming no other Test subscription workflow still needs it.
- 2026-10-10: Isolated Test Worker `reeltranscript-creem-test`, D1, and R2 were created. Test webhook `wh_test_5out20ocTxjGp6tNm8lznH` was bound to the isolated Worker. A prior Test API key was accidentally reflected in a diagnostic log after malformed browser text extraction; it was rotated immediately with user approval. Its replacement is stored only as a Cloudflare encrypted secret. The code now rejects malformed keys before constructing request headers. No secret value is stored here.
- 2026-10-10: Hosted Test checkout returned to `/pro/success` and showed 200 minutes ready. Creem delivered `checkout.completed` with HTTP 200. Isolated D1 showed one active 200-minute grant and one purchase ledger entry. Resending the same event left grant count and minted minutes unchanged. A full Test refund changed the grant to `refunded`, remaining minutes to 0, and added a -200 ledger entry. The unsigned webhook probe returned HTTP 401. The temporary Test Worker's anonymous-Pro flag was then set to `false` and its unauthenticated `/api/auth/me` response was verified.
- 2026-10-10: Created active Production one-time product `prod_78MHNyVSNJQnH788lYqoJp` at $4.99. The existing Production webhook `wh_4fOkT1rhIGWVUuCi2Mmljw` is enabled for `checkout.completed`, `refund.created`, and `dispute.created` among its 13 events. Existing monthly and annual products were unchanged.
- 2026-10-10: Production browser QA found that an older pending monthly checkout prevented a new credit-pack checkout. Pending lookup and creation were scoped by plan, preserving same-plan recovery and allowing independent plans; a regression test was added. The full check and OpenNext build passed again. Cloudflare deployed final version `c138ba93-b536-4c1d-8f36-7f45e6761ac3` on both production domains, and the isolated Test Worker was kept current with anonymous access disabled.
- 2026-10-10: Production D1 migration `0010_credit_pack.sql` applied. The pre-migration production `orders` count was 16. A browser click on the production $4.99 button opened the Creem live-mode checkout for `prod_78MHNyVSNJQnH788lYqoJp`; the hosted page displayed the correct price and one-time terms. This non-paying QA checkout is marked `traffic_class=release_qa`, `status=pending`; production credit grants remain 0. A genuine Production purchase remains unverified by design; do not represent Test payment as live revenue.
