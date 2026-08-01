# ReelTranscript P0/P1 execution checklist

Started: 2026-08-01 (Asia/Shanghai)
Scope: local code, read-only production/platform verification, benchmark, SEO, product workflow, and distribution preparation.
Initial boundary prohibited commit, push, and deploy; the user explicitly authorized those actions later on 2026-08-01. Production-secret changes, production test switches, payments, and external publication remained prohibited.

Evidence state is limited to `verified`, `partial`, `missing`, or `waiting_platform_refresh`. Action result is tracked separately as `completed`, `partial`, or `blocked`.

## P0 — data and reliability

| ID | Verification target | Action result | Evidence state | Evidence |
|---|---|---|---|---|
| P0-01 | Inventory browser analytics, API stages, D1 aggregates, billing events, and privacy boundaries | completed | verified | `src/lib/analytics.ts`, `src/components/AnalyticsTracker.tsx`, `src/server/metrics.ts`, metric dictionary |
| P0-02 | Canonical funnel events and required non-PII dimensions exist | completed | verified | Client funnel + API aggregate implementation; `migrations/0006_operational_funnel.sql` applied to production and `operational_funnel` verified by remote query |
| P0-03 | Creem return attribution risk has a safe code mitigation and exact GA4 admin checklist | completed | partial | Query/checkout ids removed from page dimensions and same-tab first-touch retained; GA4 unwanted-referral setting remains a manual admin action |
| P0-04 | Metric dictionary, weekly operating table, and reconciliation queries exist | completed | verified | `operations/analytics/*` |
| P0-05 | Instagram remains noindex and outside the sitemap until the 46-URL and quota gates pass | completed | verified | `src/app/instagram-transcript-generator/page.tsx`, `src/app/sitemap.ts` |
| P0-06 | Twenty public-video sample manifest and scoring schema exist; all ReelTranscript inputs attempted | partial | partial | 20/20 attempted; 20/20 returned 429 before resolver because the anonymous daily allowance was already exhausted; denominator 0 |

## P1 — acquisition and activation

| ID | Verification target | Action result | Evidence state | Evidence |
|---|---|---|---|---|
| P1-01 | Full route-level SEO matrix covers indexability, sitemap, robots, canonical, redirects, schema, internal links, title, and H1 | completed | verified | Production audit covers 32 routes + 10 redirects; post-deploy smoke verified apex HTTP and `www` 308 redirects, 17/17 sitemap URLs at 200, canonical, robots, and noindex boundaries |
| P1-02 | Homepage exclusively owns the TikTok transcript cluster; Extractor owns script/extractor/analyzer intent | completed | verified | Production audit plus local browser QA |
| P1-03 | Visible claims, limits, samples, FAQ, and schema are mutually consistent | completed | partial | Pricing/limits/schema aligned and sample labeled illustrative; a real publishable result sample remains missing |
| P1-04 | Batch produces a cross-video research table with evidence navigation, correction, project tags, and safe Markdown/CSV exports | completed | verified | `src/components/batch/BatchWorkspace.tsx`; local browser QA |
| P1-05 | Library supports research organization and correction rather than transcript-only collection | completed | verified | Existing title/tags/search plus correction/re-analysis; no new infrastructure-backed project entity added |
| P1-06 | Thirty valid referral-domain targets are individually verified with entry point, target page, status, and exchange value | completed | partial | 30 unique domains; 21 entries returned 2xx, 9 retain 403/429/account/payment/reciprocal-link boundaries |
| P1-07 | Directory pack, UTM table, channel-specific drafts, and real community-question answers are ready without publishing | completed | verified | `operations/distribution/*`; all submission states remain `not_submitted` |
| P1-08 | Typecheck, lint, tests, build, and artifact reconciliation pass without removing or skipping tests | completed | verified | `npm run check`, OpenNext build, `npm audit --omit=dev`, `git diff --check` all exit 0 |

## Stop conditions and blockers

- GA4/GSC/Bing/Clarity/Plausible admin changes remain read-only unless a later user message explicitly authorizes them.
- Competitor paywalls are recorded as `waiting_authorization`; no plan is purchased.
- CAPTCHA, anti-bot, private/deleted media, quota refusals, and inaccessible platform data remain `partial` or `missing`; they are not bypassed.
- Instagram indexing remains blocked until the real 46-URL gate has at least 90% success and the billing-cycle/quota settings are verified.
- Server funnel aggregation is deployed and migration 0006 is applied. GA4/Plausible UI-event visibility remains `waiting_platform_refresh` until their reporting windows refresh.
- Benchmark completion is blocked by the current anonymous allowance unless an existing authorized Pro account is used or the user explicitly authorizes a controlled gate run. No switch was opened.
