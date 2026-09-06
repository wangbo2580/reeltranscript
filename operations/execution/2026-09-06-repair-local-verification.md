# ReelTranscript repair closeout — 2026-09-06

Status: LOCAL_VERIFIED / NOT_DEPLOYED / NOT_COMMITTED.

## Scope and changes

- ASR adapter now distinguishes configuration, HTTP authentication, rate limiting, other HTTP rejection, upstream outage, network/request timeout, invalid response, failed task/subtask, missing result URL, empty transcript and polling timeout.
- HTTP failures during polling fail immediately. Each fetch has a 15-second timeout; the existing 90-second polling window remains (an in-flight request can extend elapsed time beyond that window). No automatic billable submission retries added.
- Whitespace-only transcripts fail rather than producing a successful empty result.
- Raw upstream error messages are not forwarded. API errors expose our safe reason and a generated support reference, while server logs contain reference, phase, reason and numeric upstream HTTP status only. Existing aggregate operational_funnel stores reason, not per-request references. No DB migration needed.
- Free and Pro retain Markdown/CSV audit exports; homepage no longer labels exports Pro-only. Free comparison remains 3 videos and Pro 10.
- Prices, paid entitlements, payment integration and refund implementation unchanged. Next.js route-handler guidance informed retaining the existing response contract and quota-refund path before emitting diagnostics.

## Local verification

- TypeScript: PASS; ESLint: PASS.
- Node tests: 48/48 PASS; Vitest: 65/65 PASS, including 17 new adapter cases and 2 route refund cases. Added a Free export-copy contract test.
- Route mocks verify Free quota returned once; Pro job and reserved 30 seconds returned once; diagnostic output excludes source URL and user ID. All ASR calls mocked; no real model, payment, or production mutation.
- Production Next.js build: PASS. Existing middleware-to-proxy deprecation warning remains; unrelated migration not included.
- git diff --check: PASS (Windows line-ending notices only).
- No browser visual verification; only copy changed in one presentation component.

## Evidence boundaries and next gate

These repairs do not retroactively establish the cause of historical generic transcription_rejected failures. provider_task_failed alone does not prove exhausted balance, invalid audio or another specific vendor cause. Classification improves future diagnostics after deployment; it does not establish conversion or retention uplift.

Future comparisons must group old broad and new specific failure reasons by event to avoid apparent discontinuities. Request references are available only in Worker logs subject to configured retention; aggregate D1 evidence does not recover them.

Deployment requires separate authorization. No scheduled monitoring created or enabled. Existing unrelated untracked operations files preserved.
