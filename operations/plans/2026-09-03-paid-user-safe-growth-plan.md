# ReelTranscript paid-user-safe growth plan — 2026-09-03

## Decision

Operate two tracks together:

1. `PROTECT_EXISTING_USERS`: preserve the paid contract and keep the current transcription, entitlement, Library, batch, export, checkout, portal, and cancellation-period flows working.
2. `EXPAND_VALIDATED_DEMAND`: continue publishing evidence-backed inner pages and additive tools; measure each keyword page from landing through successful use and paid intent.

The first production payment validates one real WTP event. It does not validate stable conversion or retention, and it does not justify freezing growth.

## Immutable compatibility baseline

- Pricing: `$8/month` and `$59/year`.
- Pro allowance: 300 transcripts and 900 transcription minutes per month.
- Per-item cap: 60 minutes.
- Existing paid functions: Library, up-to-10 batch, TXT/SRT/VTT and current research exports.
- Billing rights: active access through the paid period, including scheduled cancellation through period end; failed jobs do not consume reserved allowance.

Any release that removes, narrows, hides, or breaks this baseline is `BLOCKED` until corrected.

## Release sequence

### Release A — additive subtitle acquisition

- Publish `/tiktok-subtitle-downloader` for the validated subtitle/downloader task.
- Keep the existing homepage, account, Library, batch, checkout, portal, and non-subtitle export behavior unchanged.
- Verify desktop/mobile, TikTok-only validation, SRT/VTT/TXT output, sitemap/canonical, and paid-contract regression.

### Release B — hidden translator canary

- Deploy the translator API and direct page without navigation, sitemap, indexability, or pricing claims.
- Run one rights-cleared short-video production sample.
- Require successful transcription, aligned translation, bilingual exports, failure refund, event recording, and bounded cost.
- If any provider or entitlement check fails, keep the feature hidden and leave the existing product unaffected.

### Release C — public translator acquisition

- Only after Release B passes, add `/tiktok-translator` to navigation and sitemap and enable `index,follow`.
- Add pricing language only for behavior proven in production.
- Observe landing → submit → translation completed → edit/export → pricing/upgrade separately from the core transcript funnel.

### Continuing keyword/page expansion

- Continue from real demand and SERP evidence, not feature naming alone.
- Each page owns one task family and must avoid cannibalizing the homepage or Script Extractor.
- Every new provider-backed function gets the same hidden-canary gate; deterministic client-side tools can use a lighter compatibility gate.

## D1 / D3 / D7 checks

- D1: subscription status and entitlement, core completion/failure, failed-job quota preservation, new-page landing and submit.
- D3: payer repeat use, core regression, provider failure and latency, first new-page activation.
- D7: repeat project, Library/batch/export adoption, new-page GSC query ownership, successful uses, pricing and upgrade behavior.
- D30: renewal/cancel/refund and support history. Only then judge retention.
