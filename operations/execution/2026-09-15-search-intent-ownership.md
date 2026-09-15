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
