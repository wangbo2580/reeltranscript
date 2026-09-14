# ReelTranscript retention repair — 2026-09-14

## Scope lock

- Week: 2026-09-14 through 2026-09-20, Asia/Shanghai.
- User decision: do not add pages or editorial content this week. Work only on retention, funnel repairs, and optimization of existing product surfaces.
- Canonical business plan: `D:\AILHJH\growth-console\docs\reports\2026-09-14-reeltranscript-1k-mrr-plan.md`.
- Paid contract is frozen: `$8/month`, `$59/year`, 300 transcripts, 900 minutes, 60-minute item cap, 10-URL Batch, Library, and existing exports.

## Diagnosed retention break

The Library API and explicit-save contract already existed, but the action was placed after the transcript, analysis, Research Pack, and feedback. Anonymous users were sent through Google sign-in without a result-specific save continuation. Compact acquisition tools also did not add completed results to device history. Production had successful signed-in use but zero saved transcripts, so the retention path was available technically and weak operationally.

## Local repair

- Promote **Save to Library** / **Sign in & save** immediately below the completed result header, before long result content.
- Preserve an explicit anonymous save request in current-tab `sessionStorage` for at most 15 minutes, return to the same existing route after Google OAuth, restore the result, and complete that save. No transcript is uploaded before the explicit click and successful authentication.
- Keep successful results in the existing device-local history on every current URL tool, including compact acquisition surfaces.
- Replace the old same-session proxy with conservative `second_success_cross_day` measurement based on the browser's local calendar day.
- Add Library actions to copy or download a saved transcript again, start another transcript, or move into a 2+ video Batch.
- Expose sign-in/save on an already completed anonymous Batch; its existing 24-hour device draft recovers after login.
- Add retention metric definitions and tests for cross-day boundaries, pending-save path binding, and expiry.

## Terminal state

`LOCAL_VERIFIED / NOT_COMMITTED / NOT_DEPLOYED`

- TypeScript: PASS.
- ESLint: PASS.
- Node tests: 62/62 PASS, including local-day retention and pending-save path/TTL checks.
- Vitest: 71/71 PASS.
- Next.js production build: PASS, 47 generated targets; no route was added by this repair.
- Local browser: `/`, `/library`, and `/batch` loaded with meaningful content and no Next.js error overlay. Anonymous auth-gated states rendered correctly. A real OAuth round trip and a real Library write were not executed because the local server intentionally lacked production auth/D1 secrets.
- Existing non-blocking browser warnings about the shared page-shell image `sizes` hint remain outside this retention scope.

No route, sitemap entry, pricing, Creem configuration, entitlement, provider routing, D1 migration, or external submission was added or changed.
