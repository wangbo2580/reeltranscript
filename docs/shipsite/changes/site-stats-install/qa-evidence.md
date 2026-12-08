# QA evidence — site-stats install (analytics tags + site events)

Change: install the site's measurement on the live site (Clarity, GA4, GTM,
Cloudflare Web Analytics, Plausible from `lib/site-config.json` →
`analyticsTags`, production build only) and add `POST /api/_site/events`
backed by the `shipsite_events` D1 table.

Status legend: ✅ verified · ⏳ performed by the runtime/deploy agent (verdict
recorded by ShipSite, never self-reported here) · ⚠️ residual to clean up.

## 1. Static verification (this agent, from repository snapshot)

Verified against the pinned base commit `e8fa1c48c04b27f153e7292e51f23b416916092b`.

- ✅ `src/app/layout.tsx` mounts `AnalyticsScripts` (the `"use client"`
  tag loader) and `AnalyticsTracker` (the event reporter) once in the root
  layout body, so every analytics tag and the `page_view` reporter are
  present on the home page and all routes.
- ✅ `lib/site-config.json` holds `analyticsTags` with
  `ga4: G-GKT8HWPBPM`, `clarity: zl2ai7td6i`,
  `cloudflare: 4d70057e86ff4f38978fd9f5c19049bb`, and
  `plausible: { src: https://plausible.shipsolo.io/js/script.js,
  domain: reeltranscript.com }`. No analytics id is hardcoded in the
  component path; ShipSite updates ids from the owner's settings with no
  code change.
- ✅ `src/app/api/_site/events/route.ts` exists: origin-checked,
  size-bounded (4 KB), JSON-validated POST that inserts through
  `recordSiteEvent` and returns 201 with `{ success, id }`; invalid input
  never reaches an insert.
- ✅ `migrations/0012_site_events.sql` creates `shipsite_events`
  (`id` = `'evt_' + 16 lowercase hex`, `name`, `path`, `props` JSON,
  `occurred_at`) plus the `(name, occurred_at DESC)` index, matching the
  Events plan in `operations/owner-accounts.md`.
- ✅ `next.config.ts` production CSP `script-src`/`connect-src` allow the
  vendor hosts: `www.googletagmanager.com`, `*.google-analytics.com`,
  `www.clarity.ms`, `*.clarity.ms`, `static.cloudflareinsights.com`,
  `cloudflareinsights.com`, `plausible.io`, `plausible.shipsolo.io`.
- ⚠️ Residual: `wrangler.jsonc` still carries the legacy
  `NEXT_PUBLIC_GA_ID: "G-GKT8HWPBPM"` var. The change requires ids to come
  only from `analyticsTags`; this var should be removed in a follow-up so a
  later id change never needs a code/config edit. It is outside this
  task's writable claim, so it is recorded here, not edited.

## 2. Required check — repository CI check

- ⏳ `repository CI check` (typecheck, lint, full tests, production build,
  plus the ShipSite QA data lines confirming the events route resolves and
  the built code reads `analyticsTags`). Run and recorded by the ShipSite
  runtime from the sealed change version; its verdict is authoritative and
  is not asserted by this document.

## 3. Built-output verification

- ⏳ The deploy agent confirms in the built worker/client bundles that the
  Clarity loader derives its id from `siteConfig.analyticsTags.clarity`
  (no `NEXT_PUBLIC_*` analytics id, no literal `zl2ai7td6i` baked into
  component source) and that `/api/_site/events` is present in the route
  bundle.

## 4. Migration, deploy, live verification (deploy agent)

Run in order; append the observed output lines under each step.

```bash
# 4.1 Preview first
npx wrangler d1 migrations apply reeltranscript --env preview
npx wrangler d1 migrations apply reeltranscript   # production D1
npm run deploy

# 4.2 Table exists in production D1
npx wrangler d1 execute reeltranscript --remote \
  --command "SELECT name FROM sqlite_master WHERE type='table' AND name='shipsite_events'"

# 4.3 Live home page loads Clarity (expect a request to https://www.clarity.ms/tag/zl2ai7td6i)
# 4.4 Events route answers on production
curl -i -X POST https://reeltranscript.com/api/_site/events \
  -H 'content-type: application/json' \
  -d '{"name":"page_view","path":"/","props":{"source":"qa_evidence"}}'
```

Expected: 4.2 returns one row (`shipsite_events`); 4.3 shows the Clarity
beacon loaded on the home page; 4.4 answers `HTTP/2 201` with
`{"success":true,"id":"evt_…"}`. A `page_view` row for `/` should then be
selectable from `shipsite_events` with `occurred_at` at request time.

- ⏳ Acceptance "the live home page loads clarity, site_events and POST
  `/api/_site/events` answers" — confirmed only when the 4.2–4.4 outputs
  above are appended to this file by the deploy agent after production
  deploy. This document does not pre-assert them.

## 5. Results log (append-only)

| Step | Result | Evidence line |
|------|--------|---------------|
| Static review (§1) | ✅ 2026 pass, see above | this document |
| repository CI check (§2) | pending runtime | — |
| Built-output checks (§3) | pending deploy agent | — |
| D1 migration preview + prod (§4.1–4.2) | pending deploy agent | — |
| Live Clarity + POST /api/_site/events (§4.3–4.4) | pending deploy agent | — |
