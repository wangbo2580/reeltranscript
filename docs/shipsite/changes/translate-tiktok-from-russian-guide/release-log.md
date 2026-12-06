# Release log — `/guides/translate-tiktok-from-russian/`

Change: 新增 /guides/translate-tiktok-from-russian/ 教程页
Task: task_0e7daa690e09494abce3 (预览、主人批准后合并上线并复验) · risk: low
Pinned base: b2c76e9add4921bc8a43139d0329ff6441e55093

This file is the append-only record for the release. It is written before the
release actions run, so every entry below that requires a live action is
marked PENDING until the runtime or the owner fills in the actual result.
Nothing here asserts that a check, preview, merge, deploy, or verification has
already happened.

## Pre-release state (code, from the reviewed snapshot)

- Guide page shipped at `src/app/guides/translate-tiktok-from-russian/page.tsx`:
  title/H1/meta description target "translate tiktok from russian" with
  free/online variants; self-canonical `/guides/translate-tiktok-from-russian`;
  5-step tutorial + 5-item FAQ; hero CTA and two in-body links to the
  `/translate-tiktok-from-russian` tool page; BreadcrumbList / HowTo / FAQPage
  JSON-LD mirrored from the visible content.
- Sitemap entry shipped in `src/app/sitemap.ts` (GUIDES list):
  `https://reeltranscript.com/guides/translate-tiktok-from-russian`,
  `lastModified: 2026-12-13` (GUIDE_LAUNCH_DATE), monthly, priority 0.6,
  gated on `PUBLIC_FEATURES.translator` so the sitemap can never list a
  noindexed guide.
- Quality review: PASS, no blocking issues — see `quality-review.md` in this
  directory (canonical, non-duplication vs the tool page, link reachability,
  JSON-LD mirroring, sitemap conventions).

## Release checklist

| # | Step | Owner | Status |
| --- | --- | --- | --- |
| 1 | Required checks (repository-ci) green on the change branch | runtime/CI | PENDING — result recorded by the runtime |
| 2 | Preview deployment accessible for owner review | runtime | PENDING — preview URL: _to fill in_ |
| 3 | Owner approval to merge and launch | owner | PENDING — approval reference: _to fill in_ |
| 4 | Merge to `main` and deploy | runtime | PENDING — merge/deploy commit: _to fill in_ |
| 5 | Post-launch: `https://reeltranscript.com/guides/translate-tiktok-from-russian/` returns 200 | runtime | PENDING — checked at: _to fill in_ |
| 6 | Post-launch: sitemap contains the guide path | runtime | PENDING — checked at: _to fill in_ |

## Follow-ups (non-blocking, from quality review §8)

- Confirm the guide actually shipped on `2026-12-13` (GUIDE_LAUNCH_DATE); if
  the merge/launch lands on a different date, update the constant in
  `src/app/sitemap.ts` per the sitemap's real-release-date convention.
- Optional: shorten the title / trim the description toward ~160 chars if SERP
  truncation hurts CTR; add a single contextual tool→guide link later.
- After indexing, watch which page ranks for the tool intent and consolidate
  per the standard playbook if the tool and guide swap positions.
