# ReelTranscript aggressive acquisition batch — 2026-09-14

## Decision

- Growth mode: `AGGRESSIVE_ACQUISITION / PROTECT_PAID_CONTRACT`.
- Observation windows route the next batch; they do not pause content, internal linking, indexing, or distribution.
- Scale only truthful pages with a distinct user job. Do not mass-produce synonym pages, claim unsupported platforms, or use unrelated comment spam.

## Local acquisition batch

Added eight indexable, tool-backed workflow pages under `/use-cases/`:

1. TikTok video to text
2. TikTok transcript for ChatGPT
3. TikTok competitor analysis
4. TikTok ad transcript
5. TikTok hook analysis
6. TikTok content repurposing
7. Batch TikTok transcription
8. TikTok transcripts for research

Each page has unique task framing, workflow steps, outputs, limitations, FAQs, canonical metadata, FAQ structured data, the live transcription or script-analysis entry point, and links to adjacent workflows. `/use-cases` is the hub and every route is included in the sitemap with a fixed `2026-09-14` release date.

Added `/tiktok-transcript-api` as an explicit early-access demand-capture page. It does not claim the public API is available. The CTA opens the existing privacy-conscious product-feedback flow with a prefilled API request, then collects optional frequency, value, and follow-up consent signals.

## Protected boundaries

- Existing `$8/month` and `$59/year` pricing, 300 transcripts, 900 minutes, 60-minute item cap, 10-URL batch, Library, exports, checkout, portal, and cancellation-period rights are unchanged.
- No Creem product, environment variable, D1 migration, quota, provider, public API key, MCP server, callback, or SLA was added.
- Instagram indexing gates and unsupported-platform constraints remain unchanged.

## Verification

- TypeScript: PASS
- ESLint: PASS
- Node tests: 58/58 PASS
- Vitest: 71/71 PASS
- Next.js production build: 40/40 pages PASS

Production release:

- Commit: `077f63a`
- Cloudflare Worker version: `83900efa-30b6-496b-8e48-ac9c4a303ece`
- Ten public routes (hub, eight workflows, API demand page): HTTP 200 with self-canonical URLs and present in sitemap.
- API early-access CTA: production browser verified; it opens the privacy-conscious feedback flow with the expected prefilled request and does not submit automatically.

Terminal state: `PRODUCTION_VERIFIED`.
