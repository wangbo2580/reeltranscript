# Upload transcription failure hardening

Date: 2026-09-18

Scope: existing `/tools/mp3-to-text` upload and `/api/transcribe` path only

Status: `PRODUCTION_VERIFIED / UPLOAD_PATH_HEALTHY / FAILURE_DIAGNOSTICS_HARDENED`

## Evidence and diagnosis

- The weekly production aggregate contained two anonymous upload starts and two `provider_task_failed` outcomes on 2026-09-17.
- A production canary with clear spoken English succeeded on the current production version: upload HTTP 200, Alibaba Cloud fetched the temporary `/files/{key}` object with HTTP 200, and transcription returned HTTP 200 with text and timestamps.
- The historical task failures cannot be attributed to a systemic upload outage. The old adapter discarded the provider's task-level `code`, so it could not distinguish a provider download failure, invalid/no recognizable audio, and an unknown task rejection.
- Alibaba Cloud's current Fun-ASR HTTP contract returns safe diagnostic `code` fields at task or failed-subtask level. Raw `message`, source URLs, task IDs and transcript content remain excluded from logs and metrics.

## Change

- Parse only allowlisted provider codes matching `[A-Za-z0-9._-]` and at most 80 characters.
- Classify `InvalidFile.DownloadFailed` / `FILE_DOWNLOAD_FAILED` as `provider_download_failed` with a retryable upload-again response.
- Classify `NO_VALID_AUDIO_ERROR` and equivalent safe invalid-audio codes as `invalid_audio` with an actionable clear-speech response.
- Preserve unknown codes as `provider_task_failed` and never expose unsafe values.
- Record the safe provider code in structured server logs while keeping low-cardinality funnel metrics on the owned reason.
- Preserve the existing failed-job quota refund and temporary-file cleanup contracts. The adapter still does not resubmit a potentially billable ASR task.

## Local gates

- `npm.cmd run check`: PASS.
- TypeScript: PASS.
- ESLint: PASS.
- Node tests: 62/62 PASS.
- Vitest: 76/76 PASS, including provider-code classification and unsafe-code non-disclosure.
- Next production build: 47/47 generated targets PASS.

## Boundaries

- No pricing, entitlement, Creem, rate-limit, provider-routing, D1 schema, page, sitemap or editorial change.
- The change improves diagnosis and user recovery for future task failures; it does not retroactively prove the cause of the two September 17 failures.

## Production release and canary

- Commit `5f2922e` was pushed to the feature branch and `origin/main`.
- Cloudflare Worker version: `57ddb225-c421-404e-b78b-0615291bca8f`.
- Three valid spoken-WAV production canaries passed on 2026-09-18: one current-production baseline before release and two after release.
- All three uploads returned HTTP 200 and all three transcription requests returned HTTP 200 with non-empty transcripts and timestamped duration.
- Cloudflare realtime logs confirmed Alibaba Cloud fetched the temporary `/files/{key}` resources with HTTP 200 and the two post-release requests ran on version `57ddb225-c421-404e-b78b-0615291bca8f`.
- Temporary test files were removed. No production secret, D1 migration, R2 configuration or entitlement was changed.
