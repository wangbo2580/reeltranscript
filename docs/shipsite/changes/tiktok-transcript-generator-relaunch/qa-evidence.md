# QA Evidence — /tiktok-transcript-generator relaunch

Change: re-land the /tiktok-transcript-generator/ tool page on main (the earlier
branch was abandoned over merge conflicts) with the working TranscribeTool as
the first screen, keyword-complete metadata, a single sitemap mount carrying the
approved release date, and internal links to the existing tool pages.

- Reviewed at pinned base commit: `929d3d04898672514b013588e77018f98f84ad10`
- Method: **source-level static verification** of the merged change source —
  `src/app/tiktok-transcript-generator/page.tsx`, `src/app/sitemap.ts`,
  `src/lib/seo-pages.ts`, `next.config.ts`, and
  `src/app/tiktok-transcript-generator-alternatives/page.tsx`. No live HTTP
  request or rendered-DOM crawl was performed in this task; those live checks
  are the explicit post-merge TODO in section 4.

## 1. Five pre-merge checks

| # | Item | Result | Detail |
|---|------|--------|--------|
| 1 | Route returns 200, tool is the first screen | PASS (source-level) | 1.1 |
| 2 | Title / H1 / description contain the target word + free/online variants; canonical self-references | PASS (source-level) | 1.2 |
| 3 | Sitemap contains exactly one entry; lastModified is the approved release date | PASS (source-level) | 1.3 |
| 4 | Internal links reachable (incl. the two required tool pages) | PASS (source-level) | 1.4 |
| 5 | No duplication with homepage, alternatives page, or blog tutorials | PASS (source-level) | 1.5 |

### 1.1 Route + first-screen tool

- `src/app/tiktok-transcript-generator/page.tsx` exports a default page
  component, so the App Router serves `/tiktok-transcript-generator` directly
  (production host `reeltranscript.com` per `wrangler.jsonc` routes and
  `APP_ORIGIN`).
- `next.config.ts` configures 11 redirects; none matches
  `/tiktok-transcript-generator`, and no `rewrites()` are defined, so nothing
  intercepts the route. With the production build succeeding, the route is
  expected to return HTTP 200; the live HTTP confirmation is deferred to
  section 4.
- The hero section renders `<TranscribeTool compact
  trackLocation="tiktok_transcript_generator" ...>` immediately under the H1 —
  the working transcribe tool is the first screen, above the breadcrumb and all
  body copy.

### 1.2 Metadata, canonical, JSON-LD

- Title: `Free TikTok Transcript Generator — Online, No Sign-Up` — target
  keyword plus `Free` and `Online`.
- H1: `Free TikTok Transcript Generator`; online variants appear in the hero
  eyebrow (`Free Online Tool`) and the sub-line (`Free · Online · No sign-up
  needed`).
- Description: `Generate a free transcript ... in this online tool ... No
  sign-up.` — keyword plus `free` and `online`.
- Canonical: `alternates.canonical = https://${CANONICAL_HOST}/tiktok-transcript-generator`
  — self-referencing; the OpenGraph `url` matches the same value.
- JSON-LD is emitted through `safeJsonLd` as one `@graph` with three nodes, all
  `@id`-anchored to the canonical URL: `SoftwareApplication` (`#software`,
  `offers.price = "0" USD`, featureList), `BreadcrumbList` (`#breadcrumb`), and
  `FAQPage` (`#faq`) whose 6 questions mirror the visible FAQ exactly.

### 1.3 Sitemap: exactly one entry

- `src/app/sitemap.ts` mounts the page once, in `launchEntries`:
  `${SITE.url}/tiktok-transcript-generator`, `changeFrequency: monthly`,
  `priority: 0.9` via `HIGH_PRIORITY_ROUTES`.
- Single-entry guards verified in source:
  - `/tiktok-transcript-generator` is **not** in `STATIC_ROUTES`
    (`src/lib/seo-pages.ts`), so `staticEntries` cannot emit it;
  - the `dedicatedRoutes` set additionally filters it out defensively if it is
    ever added to `STATIC_ROUTES` later;
  - `SITEMAP_EXCLUDE` is empty, so nothing is hidden or re-included.
- `lastModified` = `TIKTOK_TRANSCRIPT_GENERATOR_LAUNCH_DATE = "2026-12-13"`,
  documented in-source as the actual approved release date with an explicit
  never-backdate rule.
- Release-day check: if the merge/deploy slips past 2026-12-13, update this
  constant to the real release date before going live (see section 4).

### 1.4 Internal links reachable

Links on the new page, checked against `STATIC_ROUTES` and the repository file
index:

| Link | Target exists |
|------|---------------|
| `/tiktok-transcript-with-timestamps` (required) | yes — in `STATIC_ROUTES` |
| `/tiktok-script-extractor` (required) | yes — in `STATIC_ROUTES` |
| `/tiktok-transcript-generator-alternatives` | yes — in `STATIC_ROUTES`; page source present |
| `/tiktok-subtitle-downloader` | yes — in `STATIC_ROUTES` |
| `/#pricing` (homepage pricing anchor) | homepage route `/` is in `STATIC_ROUTES`; the `#pricing` anchor itself was not independently re-verified in this pass (homepage source outside review scope) |

Both change-required links (`/tiktok-transcript-with-timestamps` and
`/tiktok-script-extractor`) resolve.

### 1.5 No duplication with existing pages

- **Homepage product page:** the body sections and the 6-item FAQ are
  page-specific; the homepage SEO card blurb for this route is a different
  sentence; title and H1 are unique to this page.
- **/tiktok-transcript-generator-alternatives:** that page is a 5-vendor
  decision-guide comparison with its own 4-item FAQ and a methodology note; it
  shares no paragraphs, headings, or FAQ entries with the new page, and the
  intent differs (comparison vs. working tool).
- **Blog tutorials** (`how-to-get-tiktok-transcript`, `transcribe-tiktok-video`,
  `instagram-reel-to-text`): informational how-to posts; the new page links to
  the related workflows instead of reproducing their steps; no shared FAQ text.

## 2. Required CI check

`npm run check` (typecheck → lint → test → build) is the required check for
this task and is executed by the governed pipeline / repository CI after this
patch lands on the task branch. Its result is recorded by the pipeline; it is
not asserted in this document.

## 3. Observations (non-blocking)

- The alternatives page still points its generic `free TikTok transcript
  generator` anchor at the homepage `/`. Retargeting it to
  `/tiktok-transcript-generator` after launch is an optional follow-up and is
  not required by this change's acceptance.

## 4. Post-merge production re-verification — PENDING (not part of this task)

To run after merge + deploy, before closing the change:

1. `https://reeltranscript.com/tiktok-transcript-generator` returns HTTP 200 in
   production and the tool renders on the first screen.
2. Rendered `<title>`, meta description, and `<link rel="canonical">` match
   section 1.2; the JSON-LD parses and matches the visible FAQ.
3. Live `/sitemap.xml` contains exactly one `/tiktok-transcript-generator` URL
   whose `lastmod` equals the real release date (bump
   `TIKTOK_TRANSCRIPT_GENERATOR_LAUNCH_DATE` if the deploy date differs).
4. Tool smoke test: transcribe one rights-cleared public TikTok URL end to end
   (result renders, timestamp toggle works, TXT copy works).
5. Search Console: re-check index status for the target keyword after recrawl.

Status: **pending** — to be executed only after the change branch is merged and
deployed. Do not mark these items complete before production is live.

## 5. Verdict

Source-level QA passes all five pre-merge checks at pinned commit
`929d3d048986`. The page is ready for merge; live HTTP, rendered
metadata/canonical, sitemap, and tool verification in production remain a
post-launch TODO (section 4).
