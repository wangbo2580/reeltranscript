# ReelTranscript funnel and acquisition repair — 2026-10-20

Status: `PRODUCTION_DEPLOYED / PUBLIC_SMOKE_PASSED / PAYMENT_CAUSE_PARTIAL / REAL_CREDIT_PAYMENT_UNVERIFIED`.

## Production read-only evidence

- Creem Store `AIwebtools` is approved and already has production monthly, annual, and one-time products. No product, key, webhook, secret, or customer setting was changed in this batch.
- Creem production analytics for 2026-09-20 through 2026-10-20 show three created checkouts, zero completed, and three abandoned. The dashboard aggregates do not expose an individual payment-decline reason or a reliable checkout-to-local-order join.
- Production D1 has two natural pending/open orders created on 2026-10-05 (monthly) and 2026-10-17 (200-minute pack); the 2026-10-10 pack order is `release_qa`, not a prospect. Since 2026-10-01, `webhook_events` records one processed `subscription.expired` and no `checkout.completed`. No production charge or entitlement was created by this work.
- For 2026-10-13 through 2026-10-19 UTC, natural technical failures were concentrated in TikTok single-video jobs: ten `provider_download_failed`, eight `provider_task_failed`, one `request_timeout`, all after a RapidAPI resolver; seven `source_unavailable` and two resolver HTTP failures were separate. These are event counts without a task-level denominator or retained user media URL, so this does not prove a single root cause. The pre-existing local failure-recovery UI and provider wording changes were included in this release, not represented as a provider fix.

## Released changes

1. A free translation-limit or free-size failure now offers both the $4.99 one-time 200-minute pack and $8/month Pro, with truthful terms. The existing same-tab pending-workflow mechanism keeps the source URL.
2. The resumed credit-pack job now explicitly asks the server to use minute credits. Before this change, a short video could take another free transcription slot and hit the free translation limit again despite a purchased pack. When a signed-in user already has available minutes, the translation-limit panel offers to use those credits directly rather than sell another pack. The server requires a signed-in user, checks available balance, reserves the user's credits, and continues to refund reservations on failed ASR. Client-selected `useCredits` cannot grant access or choose a product.
3. The translation API now marks free daily/size blocks as eligible for a credit pack. Tests cover both upgrade flags and credit-funded translation bypassing the free daily limit.
4. The homepage and `/tools` now route the observed English-translation task to its distinct owner page. The owner page explains what the one-time pack actually covers and that a prior free transcript must be rerun with paid minutes; no near-duplicate page or sitemap URL was added.
5. The Blog index's tool chooser now sends the English-translation task to the same owner page rather than the generic translator. The Growth Console long-term promotion profile and generated submission handbook now include that owner URL with an accurate one-time-pack description. This prepares outreach material; no external submission was made.
6. Future ASR failures will log only the resolver's bounded media-kind category and a classified provider hint, alongside the existing support reference. Raw video URLs, signed media URLs, and provider messages remain excluded. This improves the next incident's diagnosis but does not establish or repair the historical RapidAPI/ASR root cause.
7. Production browser review found the translation landing's sidebar still advertised Pro alone. A follow-up source commit changed the sidebar to show the $4.99 pack and $8/month Pro from the central price contract, with a compare-plans link. The subtitle workflow sidebar uses the same truthful choice.

## Release verification

- Source commits `69d564a` and `b51a2fc` were pushed to both `origin/main` and `origin/agent/reeltranscript-p0-p1-funnel-workflow`. The final source is `b51a2fc`; unrelated untracked operation documents were not included.
- Final `npm.cmd run check` passed typecheck, lint, 86 Node tests, 106 Vitest tests, and the 55-route Next build. OpenNext Cloudflare build completed. `git diff --cached --check` passed. Remote D1 reported no pending migrations.
- Cloudflare deployed source release Worker version `5a13299e-e156-4946-afcf-bcc6bb73578f` to both custom domains. A later Wrangler deployment, `a08672ff-14be-4693-94ea-ce6a428ed3d4`, appeared at 100% traffic at 2026-10-20 07:24 UTC; the cause of that additional upload was not established. The later live translation page still returned HTTP 200 and rendered the new $4.99 pack, $8/month Pro choice, and compare-plans link. Required remote secret names remained present; no secret value was read or changed.
- Public `/`, `/blog`, `/tools`, `/translate-tiktok-video-to-english`, `/account`, `/api/usage`, and `/sitemap.xml` returned HTTP 200. Anonymous billing status, checkout, and reconcile requests plus an unsigned webhook returned HTTP 401. In local Chrome, the homepage link navigated to the translation owner; after final deployment the translation page displayed both plans and its console had zero captured errors. No checkout or payment was created in this release QA.

## Gates and next actions

- The local and Cloudflare builds displayed only the pre-existing Next middleware deprecation and Windows OpenNext compatibility warnings. No migration, billing product, price, or production secret was modified.
- A controlled real $4.99 production payment, tax/receipt, webhook, exact credit grant, translation continuation, portal, and refund behavior still need user-run verification after deployment. Do not claim `FIRST_REAL_PAYMENT_VERIFIED` for the pack.
- Creem individual checkout retrieval requires a scoped production API key. The deployed secret is intentionally not readable; do not rotate or expose it just to diagnose these two abandoned checkouts. Until an authorized read-only path is available, keep reason `UNKNOWN`, not “price”, “declined card”, or “still open”.
- The RapidAPI/ASR media failure needs a privacy-safe reproducible public sample or stage-specific provider evidence before changing resolver precedence or retrying paid ASR calls. Continue to offer the existing link retry and audio-upload fallback meanwhile.
- The broader SEO owner split (including GSC query-to-URL movement and the two discovered-but-not-indexed use-case pages), payment funnel/retention cohorts, and refreshed external-link opportunity verification remain unproven or outstanding. Do not infer traffic impact from these local links.
- The existing serialized Semrush competitor-backlink script was attempted for four direct competitors at Top 50. The first target did not return a structured result within a bounded ~90-second wait, so the run was stopped; this is `PARTIAL / NOT_REFRESHED`, not an authentication diagnosis. No browser fallback, external submission, or new backlink fact was produced.
- A local server and the live `/blog` returned HTTP 200 and rendered a link to the English-translation owner. This is delivery verification, not evidence of crawl, index, traffic, or revenue improvement.
- Source code is committed and deployed. Existing unrelated untracked operation documents were not removed or included.
