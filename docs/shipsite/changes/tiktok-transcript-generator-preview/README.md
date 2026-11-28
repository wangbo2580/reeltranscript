# Preview & approval package — `/tiktok-transcript-generator/`

**Change:** 新增独立工具页 `/tiktok-transcript-generator/`，目标词 `tiktok transcript generator`（含 free / online 变体）。
**State:** `AWAITING_OWNER_APPROVAL` — 主人批准前不合并、不部署。
**Change branch:** `shipsite/change-chg-94bc0215b7e54b93ae9f-v1` · pinned base `2b92752fc1642187b7bb9fbc1ec797c520863d2e`

## What the change branch contains

Two code surfaces, both already integrated into the change branch:

1. `src/app/tiktok-transcript-generator/page.tsx` — the new tool page (task commit `2995d662745e`).
2. `src/app/sitemap.ts` — sitemap mount for the new route (task commit `5eb114d43e7d`).

Nothing else changed. Rollback is deleting the page directory and removing the single `EXTRA_STATIC_ENTRIES` line.

## Static evidence (read from the repository snapshot at the pinned base)

### SEO surface

| Item | Evidence in `src/app/tiktok-transcript-generator/page.tsx` |
| --- | --- |
| Title | `TikTok Transcript Generator — Free & Online, No Signup` |
| Meta description | Paste a public TikTok link into this free online TikTok transcript generator — clean, editable text in seconds, timestamps included. No signup or install. |
| H1 | `TikTok Transcript Generator — Free & Online` |
| Canonical | `alternates: { canonical: "/tiktok-transcript-generator" }` — self-canonical; OpenGraph `url` on the same path; page-specific Twitter card; JSON-LD `SoftwareApplication` + `BreadcrumbList` + `FAQPage` via `safeJsonLd`. |

### First-screen tool

`TranscribeTool` — the site's existing transcription component — renders in the hero section above all body copy, with `trackLocation="tiktok_transcript_generator"`. Pasting a public TikTok URL reuses the existing transcription pipeline; this change adds no new transcription code.

### Positioning vs. neighboring pages (no duplicate intent)

- `/` keeps the full product pitch; the new page keeps to the single generator job.
- `/tiktok-transcript-generator-alternatives` keeps the vendor comparison and is linked as the still-comparing-tools hand-off.
- `/blog/transcribe-tiktok-video` keeps the step-by-step tutorial and is linked from the RELATED cards.
- Prose hand-offs link `/tiktok-transcript-with-timestamps`, `/tiktok-script-extractor`, `/tiktok-subtitle-downloader`, and `/tiktok-transcript-generator-alternatives`; the RELATED grid also links `/blog/how-to-get-tiktok-transcript`, `/use-cases`, and `/instagram-transcript-generator`.

### Sitemap and crawlability

`src/app/sitemap.ts` declares exactly one extra entry: `{ path: "/tiktok-transcript-generator", lastModified: "2026-10-27", priority: 0.9 }`. The builder upgrades the entry in place if the route is ever also listed in `STATIC_ROUTES`, so the sitemap cannot emit this URL twice by construction. `src/app/robots.ts` allows `/` and publishes `${SITE.url}/sitemap.xml`, so the page is crawlable.

Historical note: `operations/execution/2026-09-15-search-intent-ownership.md` (a dated execution log) recorded `/` as owner of the `tiktok transcript generator` query. This owner-requested change supersedes that mapping with the dedicated page; the log is intentionally left unmodified.

## Runtime verification (executed and recorded by the pipeline/CI — not self-reported here)

- Required check `check`: `npm run check` (typecheck → eslint → node tests → vitest → production build). This is the merge gate; results land in the run log.
- Preview: `npm run preview` (OpenNext Cloudflare preview of this branch) or the branch preview deployment. Checklist:
  1. `GET /tiktok-transcript-generator/` returns HTTP 200.
  2. The URL field and Transcribe control sit in the first viewport; a public TikTok URL produces transcript text with copy/download actions.
  3. `GET /sitemap.xml` contains exactly one entry for `https://reeltranscript.com/tiktok-transcript-generator`.
  4. Pre-merge live check: the path is currently absent from production, so deploy introduces no canonical or duplicate-URL conflict.
  5. Desktop + 390px mobile: no console errors, page errors, or failed requests; no horizontal overflow (per `design-qa.md` conventions).
- Preview link for approval: filled from the pipeline preview output for this branch.

## Acceptance mapping

| Acceptance criterion | Satisfied / verified where |
| --- | --- |
| 200 with first-screen tool | Page renders `TranscribeTool` in the hero; checklist items 1–2. |
| Title / description / H1 on keyword; self-canonical; sitemap mounted | SEO surface table + sitemap section. |
| No duplication with `/`, alternatives, tutorial | Positioning section. |
| Internal links to `/tiktok-transcript-with-timestamps`, `/tiktok-script-extractor`, … | Positioning section (prose + RELATED grid). |
| No other pages changed; build & QA pass | Branch diff is page + sitemap only; `check` runs in CI. |
| Preview first; merge only after owner approval | Approval gate below. |

## Approval gate

预览链接与检查证据汇总后提交主人审批；批准前不合并、不部署，不触发 `npm run deploy`。Owner approval is required before merge and deploy. Release (deploy + sitemap/IndexNow resubmission + GSC recrawl follow-up) is a separate post-approval step; impressions, clicks, and ranking stay outcome metrics for D3/D7 review, not code-completion claims.
