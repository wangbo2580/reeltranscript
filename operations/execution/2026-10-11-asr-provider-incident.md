# ReelTranscript ASR provider rejection incident

- Date: 2026-10-11 Asia/Shanghai
- Status: `PRODUCTION_FIX_DEPLOYED / SYNTHETIC_AND_PUBLIC_SAMPLE_CANARIES_PASS / NATURAL_TRAFFIC_RECOVERY_PENDING`
- Scope: production transcription reliability. No pricing, entitlement, payment, quota, or schema changes.

## User impact and diagnosis

On 2026-10-10 UTC, the attributed natural funnel recorded 12 TikTok submissions, 3 completions, 8 `provider_http_rejected` transcription failures, and 1 source-unavailable resolver failure. These are events, not distinct affected users. The day was incomplete when inspected.

At the 2026-10-11 00:06 Asia/Shanghai recheck, the still-incomplete 2026-10-10 UTC natural aggregate had grown to 15 submissions, 3 completions, 11 `provider_http_rejected` failures, and 1 resolver failure. The D1 table is day-granular, so this aggregate cannot distinguish pre- from post-deployment traffic. No natural post-fix recovery claim is supported yet.

Four original, synthetic spoken-WAV production canaries reproduced `provider_http_rejected`. Cloudflare live logs showed `phase=submit`, upstream HTTP 404, provider code `InvalidParameter`, and a bounded `model` hint. This excludes the TikTok resolver and result-file expiry as causes of these canary failures. It does not prove the vendor globally retired the prior model; the current public documentation still lists it.

The prior production binding was `fun-asr-mtl-2025-08-25`. Alibaba Cloud's current model information recommends upgraded `fun-asr`; its native asynchronous file API, timestamps, multilingual support, and published Singapore per-second price remain suitable for the existing 60-minute Pro contract. This was a minimal configuration switch, not an automatic quality upgrade claim.

## Change and verification

- `82ab348`: safely extract bounded machine-readable provider error code; never emit raw upstream message or media URL.
- `2134169`: classify upstream error text into fixed diagnostic hints without retaining the text.
- `cff5c95`: change the production and Creem-test configuration's ASR model to stable `fun-asr`.
- Full `npm.cmd run check` passed after diagnostics: typecheck, lint, Node 79/79, Vitest 86/86, Next 55/55-page build. Focused 25/25 Fun-ASR tests and typecheck passed after the model configuration change.
- Cloudflare production version `f8b4e807-d179-4a4f-b234-a6bcf2daea2f` deployed from `cff5c95`.
- Post-switch original spoken-WAV production canary: HTTP 200, 98 transcript characters, 2 timestamp segments, 7.6-second reported duration.
- Post-switch existing public TikTok benchmark sample: HTTP 200, RapidAPI resolver, 516 transcript characters, 6 timestamp segments, 31.61-second reported duration.
- Both canaries were marked `release_qa`; neither used customer content. Failed attempts were refunded by the existing quota logic.

## Remaining gates

1. Verify natural-traffic `transcription_completed` and `transcription_failed` on D1 after the deployment window, excluding `release_qa`; no user-level recovery claim is yet supported.
2. Capture 24-hour and 7-day comparable failure reasons and completion-event ratio, recognizing that aggregate event ratios are not user retention or per-job cohort conversion.
3. Benchmark quality on multilingual, noisy, long, and background-music samples before considering Qwen-Audio-3.1-ASR-Flash-Filetrans or another provider. Do not adopt Fun-ASR-Flash for the 60-minute Pro path because its documented file limit is 5 minutes.

## Sources

- Production D1: `operational_funnel_attributed`, 2026-10-10 UTC.
- Cloudflare live tail: references `802f9244-84c0-4995-ab59-9666b634c78a`, `92c7cc40-0d2f-4213-8109-34f14bb3e2ae`, `6dad3495-48c3-438f-a09c-78a3083258de` (no customer source URLs retained).
- Official Alibaba Cloud model list, pricing, and non-real-time speech-recognition guide, accessed 2026-10-11.
