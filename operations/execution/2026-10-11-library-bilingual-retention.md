# Bilingual Library retention and subtitle copy repair · 2026-10-11

Status: `LOCAL_VERIFIED / PRODUCTION_MIGRATION_APPLIED / PRODUCTION_DEPLOYED / PUBLIC_SMOKE_PASSED / AUTHENTICATED_E2E_BLOCKED`. Production payment E2E belongs to the operator and is not part of this release.

## Why

- The previous translation workflow let users edit bilingual timed segments, but only download the edits. Library saved the original transcript, so edited bilingual work could not be resumed across sessions.
- A separate acquisition audit found that `/tiktok-subtitle-downloader` genuinely offers free single-video SRT/VTT, while Terms and two older articles said Free export was TXT-only. The page also implied Library was Pro-only, although signed-in Free accounts can save up to 20 transcripts. These statements have now been aligned with code behavior; no new payment entitlement or price was introduced.

## Implementation contract

- Additive migration `0011_saved_translation_drafts.sql`: one explicitly saved draft per `(saved_transcript_id, target_language)` with `ON DELETE CASCADE`. Original transcript and bilingual drafts remain independent snapshots. Library item deletion removes both; an individual language draft can also be deleted.
- `PUT/GET/DELETE /api/library/[id]/translation` requires the signed-in owner. Input is allowlisted by language, timestamp range, segment count, and text size; client-provided `text` is replaced by edited `sourceText`. Private GET responses are non-cacheable.
- Library lists return only draft metadata. Full edited text is fetched only when opening the owned item. The account data export includes the drafts. A source transcript edit does not silently overwrite a saved bilingual snapshot.
- Saving is explicit. Signed-in users can save from the result or edit/re-save in Library. The pre-login save intent resumes both original and bilingual draft after sign-in; failed second-stage saves leave an accurate partial-save message and retry path. No background cloud autosave was added.
- Privacy copy now names edited bilingual data and its deletion boundary. The subtitle page, Terms, and two existing articles now distinguish the dedicated free single-video SRT/VTT flow from other export routes, and sitemap dates reflect the actual edits.

## Evidence and release gate

- Read-only D1 query of `operational_funnel_attributed` by UTC day, `traffic_class`, platform, event and reason: 10/11 natural TikTok 2 submit / 2 completed, no provider rejection recorded in that partial day. This is still `NATURAL_ASR_RECOVERY_INCONCLUSIVE`; it is not a distinct-user or post-release 24-hour rate. 10/10 natural TikTok had 23 submit / 7 completed / 11 provider rejections; release QA failures are excluded.
- Local in-memory SQLite applied migrations 0002 and 0011, inserted a parent and draft, deleted the parent, and verified zero child rows remained. API tests cover unauthenticated, invalid, cross-owner, retrieval, and deletion cases.
- A full remote D1 export was saved under ignored `.tmp/d1-pre-0011-20261011/` before migration; the 456,372-byte backup was not committed or printed. Migration 0011 was then applied remotely. Post-deploy D1 readback: 3 existing saved transcripts, 0 bilingual drafts, migration registry entry present. No customer rows were modified by this release.
- `npm.cmd run check` passed: TypeScript, ESLint, 82 Node tests, 94 Vitest tests, and the 55-route production build. Commit `5f45131` was pushed to `origin/main` and the working branch. Cloudflare deployment version `fe95acad-0625-4083-b4b6-ce399789b9ca` is at 100%.
- Live public smoke on 2026-10-11: `/library`, `/tiktok-subtitle-downloader`, `/terms`, `/privacy`, `/sitemap.xml`, `/api/usage` returned HTTP 200; subtitle page includes SRT and VTT, sitemap includes the 2026-10-11 edit; unauthenticated Library and translation GET returned 401.
- Authenticated create→reopen→edit→export→delete remains **not run**. The already logged-in local Chrome tab was visible, but the browser control channel timed out twice at CDP `Emulation.setFocusEmulationEnabled`. No fallback login or destructive browser action was attempted. This is a verification gap, not evidence of a product failure or a pass.
