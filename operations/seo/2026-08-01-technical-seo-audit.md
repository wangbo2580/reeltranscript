# ReelTranscript technical SEO audit

Date: 2026-08-01
Production origin: `https://reeltranscript.com`
Evidence state: `partial` — code fixes are deployed and production smoke is verified; GSC indexing is still refreshing and the real-result sample remains missing.

## Facts

- Production sitemap contains 17 URLs. All 17 returned HTTP 200, one H1, indexable robots, and a self-referencing canonical.
- Five non-sitemap probes were checked: Instagram beta, Account, Library, Batch, and payment success. All were outside the sitemap and emitted `noindex`; the Account H1 is client-rendered after auth resolution rather than present in the initial HTML.
- Ten historical/thin aliases returned 308 to `/`, `/tiktok-script-extractor`, or the noindex Instagram beta page as intended.
- `https://www.reeltranscript.com` and `http://www.reeltranscript.com` returned 308 to the canonical apex.
- Before the authorized deployment, `http://reeltranscript.com` returned HTTP 200 instead of a redirect. Post-deploy smoke now verifies a 308 to `https://reeltranscript.com/`.
- Homepage production title/H1: `Free TikTok Transcript Generator — No Sign-Up | ReelTranscript` / `TikTok Transcript Generator. From video to script structure.`
- Extractor production title/H1: `Free TikTok Script Extractor — Hook, Proof & CTA | ReelTranscript` / `TikTok Script Extractor`.
- Instagram remains `noindex, follow` and absent from the sitemap. No indexing gate was bypassed.

Raw evidence: `operations/seo/2026-08-01-production-route-audit.csv`.

## Page intent and cannibalization matrix

| Page | Primary job / keyword ownership | Index state | Judgment |
|---|---|---|---|
| `/` | Public TikTok URL to transcript; owns `tiktok transcript`, generator, video transcript, to transcript | index | Keep as the only transactional owner of the main cluster |
| `/tiktok-script-extractor` | Transcript to Hook/Problem/Solution/Proof/CTA research; owns script extractor/analyzer intent | index | Distinct result shape and H1; no main-cluster title duplication |
| `/instagram-transcript-generator` | Public Reel URL to transcript | noindex | Code/content ready, but release is blocked by the 46-URL and quota gates |
| `/blog/how-to-get-tiktok-transcript` | Compare three methods | index | Informational comparison; links to the homepage tool |
| `/blog/transcribe-tiktok-video` | Workflow and troubleshooting | index | Informational how-to; links to the homepage tool. Monitor GSC queries for overlap rather than removing pre-emptively |
| `/tools/mp3-to-text` | Uploaded audio transcription | index | Different input and intent |
| subtitle tools | Local subtitle conversion/editing | index | Different task; no TikTok landing-page claim |

No synonym thin page was restored. The removed aliases remain redirects. No YouTube downloader or bulk generic blog generation was added.

## 交付物 / Local actions completed

1. Added Cloudflare/proxy-aware HTTPS detection in middleware so apex HTTP requests redirect even when the runtime URL itself appears HTTPS behind TLS termination.
2. Added canonical-host regression tests for apex HTTP, `www`, canonical HTTPS, and localhost.
3. Removed Account/Library/Batch/Pro from robots disallow. Their explicit meta `noindex` must remain crawlable; blocking a crawler can prevent it from seeing the directive.
4. Removed duplicate brand text from the Tools index title, which production currently renders as `... ReelTranscript | ReelTranscript`.
5. Expanded homepage `SoftwareApplication.offers` so the structured data states the visible Free limit and the visible $8 Pro monthly offer.
6. Kept the Instagram route noindex and outside `STATIC_ROUTES`/sitemap.

## Visible content and Schema reconciliation

| Surface | Visible source | Schema source | Evidence state |
|---|---|---|---|
| Homepage FAQ | `FAQS` rendered by `Faq` | Same `FAQS` array | verified |
| Homepage pricing/limits | `PRICING`, Hero, FAQ | Local schema offers now state 3/day, 5 minutes, and $8 monthly | verified locally |
| Extractor FAQ | Explicit visible Q&A | Same questions/answers in JSON-LD | verified |
| Instagram FAQ/HowTo | `FAQ` and `HOW_TO_STEPS` mapped visibly | Same arrays mapped to JSON-LD | verified, page remains noindex |
| Result example | Clearly labelled illustrative on homepage and Extractor | No false accuracy/performance Schema claim | partial — a real public benchmark example still requires a successful measured sample |

## Technical checklist

| Check | Production | Local after change | Evidence state |
|---|---|---|---|
| Sitemap only contains real indexable 200 pages | pass | pass | verified |
| Canonical points to production self URL | pass on 22 page probes | pass | verified |
| Core pages not blocked by robots | pass | pass | verified |
| Noindex pages outside sitemap | pass | pass | verified |
| Noindex directive crawlable | mixed because robots blocked workspace routes | deployed and verified | verified |
| Historical aliases redirect | 10/10 returned 308 | unchanged | verified |
| `www` to apex HTTPS | pass | unchanged | verified |
| HTTP apex to HTTPS | pre-deploy fail: HTTP 200 | deployed; post-deploy HTTP 308 | verified |
| Unique title/H1 | pre-deploy pass except duplicated brand suffix on Tools; Account H1 client-rendered | Tools fix deployed | verified |
| JSON-LD parses | all detected JSON-LD parsed | aligned offers deployed | verified |
| GSC indexing state | platform report was still processing in the July 31 audit | no backend mutation | waiting_platform_refresh |

## GA4/GSC/Bing/IndexNow boundary

- No GSC or Bing URL submission was performed.
- No IndexNow script was executed against production.
- No Cloudflare Crawler Hints or Always Use HTTPS backend setting was changed.
- The middleware fix is deployed and verified. Cloudflare Always Use HTTPS remains an optional defense-in-depth backend setting; it was not changed.

## 验收清单 / Acceptance checklist

- [x] canonical does not point to a preview host
- [x] sitemap has no 404/noindex route
- [x] robots does not block core landing pages
- [x] GSC state is recorded truthfully as `waiting_platform_refresh`
- [x] production HTTP apex returns 308 to HTTPS after the authorized deployment
- [ ] real-result sample replaces or supplements the illustrative sample after benchmark evidence exists

## 下游交接 / Handoff

- Deployment and migration are complete. Post-deploy smoke tested HTTP redirects without following, all sitemap URLs, robots, canonical, core pages, noindex routes, and the usage API.
- Compare GSC page/query state after platform refresh.
- Do not open Instagram indexing until both reliability and quota gates are verified.

Final evidence state: `partial`
