# ReelTranscript search-intent ownership repair — 2026-09-15

## Scope lock

- Week: 2026-09-14 through 2026-09-20, Asia/Shanghai.
- This repair changes only existing pages, metadata, internal links, and sitemap release dates. It adds no public URL or editorial page.
- The paid contract, Creem integration, entitlements, quotas, providers, D1 schema, and retention behavior remain unchanged.

## Ownership contract

- `/` owns `tiktok transcript generator`, `tiktok transcript`, `tiktok video transcript`, and `tiktok transcript without signup`.
- `/tiktok-script-extractor` owns `tiktok script extractor`, `tiktok transcript extractor`, and `tiktok script downloader`.
- `/blog` remains an informational guide hub and `/tools` remains a utility hub; both link to the owned task pages instead of presenting themselves as alternate destinations for those tasks.
- The broader 32-query operational mapping remains in `D:\AILHJH\growth-console\config\market-intelligence.json` with `PARTIAL` evidence status.

## Local implementation

- Added a typed `SEARCH_INTENTS` contract and regression tests that prevent the core query clusters from being assigned to duplicate owners.
- Reused that contract in homepage metadata, Script Extractor metadata, navigation, footer links, and SEO cards.
- Refocused the Script Extractor title, description, first content section, structured data, and supporting anchors on extracting the spoken script first; the evidence-linked audit remains the differentiating second step.
- Reframed the blog index as an informational transcription-guide hub and replaced ambiguous internal-link labels with exact destination tasks.
- Added page-specific Open Graph and Twitter metadata for the Script Extractor, blog, tools hub, blog posts, and tool pages so they do not inherit homepage social titles.
- Updated sitemap `lastModified` only for the existing routes materially changed in this pass.

## Verification

- TypeScript: PASS.
- ESLint: PASS.
- Node tests: 62/62 PASS.
- Vitest: 73/73 PASS, including 2 new ownership-contract tests.
- Next.js production build: PASS, 47 generated targets.
- Generated HTML confirms the homepage is the only indexable page with `TikTok Transcript Generator` as Title/H1 and `/tiktok-script-extractor` is the only page with `TikTok Script Extractor` as Title/H1. The generated Blog and Tools pages have their own title, canonical, Open Graph, and Twitter metadata.
- Generated sitemap records 2026-09-15 for `/`, `/tiktok-script-extractor`, `/blog`, `/blog/transcribe-tiktok-video`, and `/tools`.
- The existing Next.js warning that the `middleware` file convention is deprecated remains outside this task.

## Terminal state

`LOCAL_VERIFIED / NOT_COMMITTED / NOT_DEPLOYED`

Deployment and Google recrawl are separate states. After deployment, request recrawl for the owned pages and evaluate GSC `query_page` rows at D3/D7; do not claim ownership improvement from code completion alone.

## Production release

- Feature commit: `25724c5` (`fix(seo): enforce core search page ownership`).
- Pushed to `origin/agent/reeltranscript-p0-p1-funnel-workflow` and `origin/main`.
- Cloudflare Worker Version: `d1529c88-6bc4-4211-9342-89bd12ed0c90`.
- OpenNext Cloudflare build and deploy: PASS; 47/47 generated targets, 167 static assets scanned, 3 changed assets uploaded.
- Production browser verification: `/`, `/tiktok-script-extractor`, `/blog`, `/tools`, and `/blog/transcribe-tiktok-video` all returned 200 with their intended Title, H1, self-canonical, and page-specific Twitter title. Captured console errors, page errors, and failed requests were all zero.
- Production API regression: `/api/usage` returned 200; anonymous `/api/billing/status` remained protected at 401.
- IndexNow ownership key verification passed and the 38-URL live sitemap submission returned `200 OK / accepted`. This is a discovery submission, not indexing or ranking proof.
- Google URL Inspection request remains `NEEDS_MANUAL_GSC`: Google has no public request-indexing API, and the Windows Computer Use native pipe was unavailable. No login or submission was claimed.

## Final state

`PRODUCTION_VERIFIED / INDEXNOW_ACCEPTED / GOOGLE_RECRAWL_NEEDS_MANUAL_GSC / EFFECT_INCONCLUSIVE`

The production signals are now internally consistent. Actual page ownership remains an outcome metric and must be evaluated after Google recrawls the changed URLs.

## Google recrawl follow-up — 2026-09-18

- Google Search Console URL Inspection confirmed that both `/` and `/tiktok-script-extractor` were already indexed before the request.
- At approximately 15:30 Asia/Shanghai, **Request indexing** completed successfully for both URLs. GSC showed **Indexing requested** and confirmed that each URL was added to the priority crawl queue.
- No CAPTCHA bypass, repeated submission, sitemap resubmission, or unrelated URL request was attempted.
- This closes the manual submission boundary only. Recrawl, query ownership, ranking, impressions, and clicks remain outcome metrics for D3/D7 comparison.

Updated state: `PRODUCTION_VERIFIED / GOOGLE_RECRAWL_REQUESTED / EFFECT_INCONCLUSIVE`.
