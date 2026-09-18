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

## Production release

- Feature commit: `9e67fbe` (`feat: repair transcript retention workflow`).
- Pushed to `origin/agent/reeltranscript-p0-p1-funnel-workflow` and `origin/main`.
- Cloudflare Worker Version: `9f2be9db-9138-4db5-8734-a2d2bd22b90c`.
- OpenNext Cloudflare build and deploy: PASS; 47/47 generated targets, 167 static assets scanned, 8 changed assets uploaded.
- Production HTTP: `/`, `/library`, `/batch`, `/tiktok-script-extractor`, `/api/usage`, and `/sitemap.xml` returned 200.
- Security regression: anonymous `/api/library`, checkout, and portal returned 401; unsigned Creem webhook returned 401.
- OAuth start returned 302 to `accounts.google.com` and set only the expected `rt_oauth_state` and `rt_auth_return` cookies. No credential or cookie value was logged.
- A known public TikTok QA sample completed in production. The rendered result exposed **Sign in & save** before the long result content and **Transcribe another**; its explicit save click created a versioned, path-bound pending draft in `sessionStorage`. Navigation was intentionally intercepted before choosing a Google account.
- A two-URL Batch rendered two independent rows, but the anonymous QA allowance had already reached the three-per-day limit; both rows truthfully returned the quota message. No bypass was attempted. The authenticated save-after-completion branch remains covered by build/tests and prior one-item completed-state UI evidence, not a fresh signed-in production write.
- Remote D1 read-only verification: one active monthly subscription with `scheduled_cancel=0`; no database changes or writes. Aggregate `saved_transcripts` remained 0 before natural-user adoption.
- Browser: homepage, Library, and Batch had meaningful content, no Next.js error overlay, and no captured page/console error from this release flow.

## Final state

`PRODUCTION_DEPLOYED / ANONYMOUS_RETENTION_FLOW_VERIFIED / PAID_CONTRACT_VERIFIED / SIGNED_IN_SAVE_E2E_NEEDS_AUTHENTICATED_USER`

The release is live. A full Google account round trip and authenticated Library write were not performed because no test account authorization was available; this boundary must be checked on the first authorized signed-in session or natural save event. Deployment success is not evidence of retention improvement.

## Authenticated production follow-up — 2026-09-18

- Reused the authorized signed-in owner session and an existing device-local transcript result. No new transcription was started, so the account's `0 remaining today` allowance was not bypassed or consumed further.
- Production Library baseline was `0 of 0 saved`.
- The first-position **Save to Library** action completed and changed to **Saved ✓**.
- Opening Library showed `1 of 1 saved`; the saved item reopened with transcript text, source link, correction field, research title/tags, copy, download, and delete controls present.
- Remote D1 read-only verification immediately after the UI flow returned `saved_total=1`, `latest_saved_at=2026-09-18 07:39:28`, `rows_written=0`, and `changed_db=false` for the verification query.
- No customer account, active paid subscription, checkout, billing state, or production secret was modified. The QA item remains in the owner's private Library; it was not deleted because deletion was outside this verification scope.

Updated state: `PRODUCTION_VERIFIED / SIGNED_IN_SAVE_E2E_PASS / LIBRARY_REOPEN_PASS / NATURAL_RETENTION_EFFECT_INCONCLUSIVE`.
