# ReelTranscript funnel and acquisition repair — 2026-10-20

Status: `LOCAL_VERIFIED / NOT_DEPLOYED / PAYMENT_CAUSE_PARTIAL`.

## Production read-only evidence

- Creem Store `AIwebtools` is approved and already has production monthly, annual, and one-time products. No product, key, webhook, secret, or customer setting was changed in this batch.
- Creem production analytics for 2026-09-20 through 2026-10-20 show three created checkouts, zero completed, and three abandoned. The dashboard aggregates do not expose an individual payment-decline reason or a reliable checkout-to-local-order join.
- Production D1 has two natural pending/open orders created on 2026-10-05 (monthly) and 2026-10-17 (200-minute pack); the 2026-10-10 pack order is `release_qa`, not a prospect. Since 2026-10-01, `webhook_events` records one processed `subscription.expired` and no `checkout.completed`. No production charge or entitlement was created by this work.
- For 2026-10-13 through 2026-10-19 UTC, natural technical failures were concentrated in TikTok single-video jobs: ten `provider_download_failed`, eight `provider_task_failed`, one `request_timeout`, all after a RapidAPI resolver; seven `source_unavailable` and two resolver HTTP failures were separate. These are event counts without a task-level denominator or retained user media URL, so this does not prove a single root cause. The existing uncommitted failure-recovery UI and provider wording changes were preserved and verified, not represented as a provider fix.

## Local changes

1. A free translation-limit or free-size failure now offers both the $4.99 one-time 200-minute pack and $8/month Pro, with truthful terms. The existing same-tab pending-workflow mechanism keeps the source URL.
2. The resumed credit-pack job now explicitly asks the server to use minute credits. Before this change, a short video could take another free transcription slot and hit the free translation limit again despite a purchased pack. When a signed-in user already has available minutes, the translation-limit panel offers to use those credits directly rather than sell another pack. The server requires a signed-in user, checks available balance, reserves the user's credits, and continues to refund reservations on failed ASR. Client-selected `useCredits` cannot grant access or choose a product.
3. The translation API now marks free daily/size blocks as eligible for a credit pack. Tests cover both upgrade flags and credit-funded translation bypassing the free daily limit.
4. The homepage and `/tools` now route the observed English-translation task to its distinct owner page. The owner page explains what the one-time pack actually covers and that a prior free transcript must be rerun with paid minutes; no near-duplicate page or sitemap URL was added.
5. The Blog index's tool chooser now sends the English-translation task to the same owner page rather than the generic translator. The Growth Console long-term promotion profile and generated submission handbook now include that owner URL with an accurate one-time-pack description. This prepares outreach material; no external submission was made.
6. Future ASR failures will log only the resolver's bounded media-kind category and a classified provider hint, alongside the existing support reference. Raw video URLs, signed media URLs, and provider messages remain excluded. This improves the next incident's diagnosis but does not establish or repair the historical RapidAPI/ASR root cause.

## Gates and next actions

- Local lint, typecheck, 86 Node tests, 106 Vitest tests, and Next build passed. A short-lived local production server returned HTTP 200, the expected translator link on `/` and `/tools`, the pricing explanation on `/translate-tiktok-video-to-english`, and self-canonicals for all three pages. The server was stopped after the check. `git diff --check` found no whitespace errors. Build displayed only the pre-existing Next middleware deprecation warning. The new Blog route was built but has not been repeated in a live deployment.
- A controlled real $4.99 production payment, tax/receipt, webhook, exact credit grant, translation continuation, portal, and refund behavior still need user-run verification after deployment. Do not claim `FIRST_REAL_PAYMENT_VERIFIED` for the pack.
- Creem individual checkout retrieval requires a scoped production API key. The deployed secret is intentionally not readable; do not rotate or expose it just to diagnose these two abandoned checkouts. Until an authorized read-only path is available, keep reason `UNKNOWN`, not “price”, “declined card”, or “still open”.
- The RapidAPI/ASR media failure needs a privacy-safe reproducible public sample or stage-specific provider evidence before changing resolver precedence or retrying paid ASR calls. Continue to offer the existing link retry and audio-upload fallback meanwhile.
- The broader SEO owner split (including GSC query-to-URL movement and the two discovered-but-not-indexed use-case pages), payment funnel/retention cohorts, and refreshed external-link opportunity verification remain unproven or outstanding. Do not infer traffic impact from these local links.
- The existing serialized Semrush competitor-backlink script was attempted for four direct competitors at Top 50. The first target did not return a structured result within a bounded ~90-second wait, so the run was stopped; this is `PARTIAL / NOT_REFRESHED`, not an authentication diagnosis. No browser fallback, external submission, or new backlink fact was produced.
- A local production server returned HTTP 200 for `/blog` and rendered a link to the English-translation owner URL after the Blog change; this is a local smoke check, not a live crawl or indexing result.
- Local code is **not committed or deployed**. Existing unrelated untracked operation documents and prior dirty edits were not removed.
