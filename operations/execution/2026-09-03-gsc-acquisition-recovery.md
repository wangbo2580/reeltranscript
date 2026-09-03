# ReelTranscript GSC acquisition recovery — 2026-09-03

## Terminal state

- `LOCAL_VERIFIED / NOT_COMMITTED / NOT_DEPLOYED`
- `GSC_REFRESH_BLOCKED`: the targeted 2026-09-03 collection wrote `0` rows because the Google OAuth token request failed. The latest stored GSC date remains 2026-08-24.
- Paid-user contract unchanged: `$8/month`, `$59/year`, 300 transcripts, 900 minutes, 60-minute per-item cap, 10-URL batch, Library, SRT and VTT.

## Evidence window and diagnosis

Stored GSC data (`provider:gsc`) compares 2026-08-18—2026-08-24 with 2026-08-11—2026-08-17:

| Window | Clicks | Impressions | CTR | Average position |
| --- | ---: | ---: | ---: | ---: |
| Current | 2 | 504 | 0.397% | 81.07 |
| Previous | 0 | 493 | 0% | 76.96 |

Impressions increased only 2.2% while average position worsened by about 4.1 positions. The primary constraint is ranking and page ownership, not snippet CTR: most impressions occur too far down the results to generate meaningful clicks.

Highest-impression pages in the current stored window:

- `/tools/srt-to-txt`: 189 impressions, 1 click, position 87.26.
- `/blog`: 75 impressions, 0 clicks, position 72.52.
- `/tools`: 61 impressions, 0 clicks, position 80.08.
- `/blog/how-to-get-tiktok-transcript`: 58 impressions, 0 clicks, position 82.91.
- `/tools/vtt-to-srt`: 54 impressions, 0 clicks, position 80.06.
- `/`: 53 impressions, 1 click, position 71.00.
- `/tiktok-script-extractor`: 11 impressions, 0 clicks, position 66.36.

The old GSC window also showed query-page ambiguity: `tiktok transcript` accrued on `/blog`, and `tiktok script extractor` accrued mainly on `/tools`. A 2026-09-03 public search sample now recognizes the homepage for the transcript task and the dedicated extractor page for the extractor task, so the treatment is to reinforce ownership rather than perform another positioning rewrite or remove hubs from the index.

## Local treatment completed

- Added a shared sitewide acquisition-link set so every footer links to the homepage transcript task, Subtitle Downloader, Translator, Script Extractor, the principal TikTok guide, and deterministic text/audio tools.
- Reframed `/blog` from a generic blog to a TikTok transcript guide hub and added a semantic tool-routing navigation block.
- Updated the highest-exposure TikTok guide to explicitly route four distinct outcomes: transcript, subtitle, translation and script extraction.
- Added truthful fixed `lastModified` values only for pages actually released or materially updated on 2026-09-02/03; no dynamic “always fresh” sitemap dates.
- Added regression tests for acquisition routing, sitemap dates and the frozen paid contract.

Verification: typecheck PASS, ESLint PASS, Node tests 40/40, Vitest 46/46, Next.js production build 30/30 pages PASS. The existing Next.js middleware deprecation warning remains non-blocking and was not introduced by this change.

## Release and measurement gates

This work is local only. It must not be described as a production SEO improvement until a separately authorized commit and deployment succeeds.

- D1 after deployment: production pages, canonicals, footer links and sitemap dates return correctly; homepage transcription, Pro entitlement, Library, Batch, SRT/VTT, checkout and portal smoke tests remain unchanged.
- D3: GSC or URL inspection discovers Subtitle Downloader and Translator, and query-page routing keeps `tiktok transcript` on `/` and `tiktok script extractor` on `/tiktok-script-extractor`. If OAuth still fails, status remains `DATA_INSUFFICIENT`, never zero.
- D7: target at least 650 impressions, 5 organic clicks, 100 combined impressions across `/`, Script Extractor, Subtitle Downloader and Translator, and at least two task pages at average position 40 or better.
- D14: target at least one non-brand query in Top 20 and at least 10 organic clicks. If the technical routing is correct but these thresholds fail, the next lever is topic-relevant editorial/referral authority, not another title-only rewrite.

## Next external lever (not executed)

Existing backlink quantity is not the same as useful authority: prior records show 43 links across 29 domains but 95.3% nofollow and no demonstrated traffic lift. A future authorized distribution batch should prioritize creator-tool comparisons, caption/accessibility tutorials, UGC-agency resource pages, video-editing workflow guides, and developer/API resource pages that can link to one exact task page. Generic automated nofollow volume should not be treated as the ranking solution.
