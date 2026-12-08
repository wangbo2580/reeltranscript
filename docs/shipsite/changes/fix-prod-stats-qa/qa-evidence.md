# QA evidence — fix-prod-stats (production build env + live re-verification)

Change: the site-stats install had merged, but the production build lacked
`NEXT_PUBLIC_BUILD_ENV=production`, so none of the Clarity / GA4 / GTM /
Plausible tags loaded and `POST /api/_site/events` answered 404 (the deployed
worker predated the events route and the `shipsite_events` migration). The
fix pins the var in the build pipeline and redeploys with D1 migrations. This
change re-verifies the live production site and records the evidence.

Status legend: ✅ verified (this agent, from the repository snapshot) ·
⏳ performed by the runtime/deploy agent (verdict recorded by ShipSite, never
self-reported here) · ⚠️ residual to clean up.

## 1. Static verification (this agent, from repository snapshot)

Verified against the pinned base commit `df9bd8874c89b67b66f4c24826b398dc20ca25ef`.

- ✅ Build-time fix is in place:
  - `package.json`: `deploy` and `upload` export
    `NEXT_PUBLIC_BUILD_ENV=production` before `opennextjs-cloudflare build`
    (which runs the Next.js production build and inlines the var into the
    client bundle). `preview` deliberately does not export it, so preview
    builds still load no tags.
  - `wrangler.jsonc`: `"NEXT_PUBLIC_BUILD_ENV": "production"` is declared in
    `vars` with a comment stating it is a build-time var exported by the
    deploy/upload scripts (also used for server-side reads); preview and
    local builds intentionally leave it unset.
- ✅ Tag gate: `src/components/Analytics.tsx` returns early unless
  `process.env.NEXT_PUBLIC_BUILD_ENV === "production"`, then mounts each
  vendor tag from `lib/site-config.json` → `analyticsTags`. With the fix, the
  production client bundle therefore appends to `document.head` on the home
  page and every route:
  - GA4 gtag.js — `window.dataLayer` is created first, then
    `https://www.googletagmanager.com/gtag/js?id=G-GKT8HWPBPM`;
  - Clarity — `https://www.clarity.ms/tag/zl2ai7td6i`
    (a configured GTM container would additionally append `gtm.js` from the
    same googletagmanager host).
  Ids come only from `analyticsTags` (`G-GKT8HWPBPM`, `zl2ai7td6i`, as
  recorded in `docs/shipsite/changes/site-stats-install/qa-evidence.md` §1);
  none are hardcoded in component source.
- ✅ CSP unchanged: `next.config.ts` `script-src`/`connect-src` still allow
  exactly the measurement hosts from the site-stats install —
  `plausible.io`, `plausible.shipsolo.io`, `www.googletagmanager.com`,
  `*.google-analytics.com` (`connect-src` also lists `www.google-analytics.com`
  and `region1.google-analytics.com`), `www.clarity.ms`, `*.clarity.ms`,
  `analytics.ahrefs.com`, `static.cloudflareinsights.com`,
  `cloudflareinsights.com`, `unpkg.com`. The fix adds and removes no domain;
  §4.4 compares the live header against this list.
- ✅ Events write path intact: `src/server/site-events.ts` mints
  `'evt_' + 16 lowercase hex` ids and inserts into `shipsite_events`
  (`id, name, path, props, occurred_at`); `src/lib/site-events.ts` POSTs to
  `/api/_site/events`; `src/components/AnalyticsTracker.tsx` installs the
  event bridge. The route itself (`src/app/api/_site/events/route.ts`:
  origin-checked, 4 KB body bound, JSON-validated, returns `201 {success,
  id}`) and `migrations/0012_site_events.sql` were statically verified in the
  site-stats QA.
- ✅ D1 binding: `wrangler.jsonc` binds `DB` to database `reeltranscript` and
  documents the pre-deploy migration command.
- ⚠️ Residual (carried over, unchanged): `wrangler.jsonc` still carries the
  legacy `NEXT_PUBLIC_GA_ID: "G-GKT8HWPBPM"` var. Removal stays a follow-up
  outside this task's writable claim; recorded here, not edited.

## 2. Required check — repository CI check

- ⏳ `repository CI check` (typecheck, lint, full tests, production build), run
  and recorded by the ShipSite runtime from the sealed change version; its
  verdict is authoritative and is not asserted by this document.

## 3. Production deploy evidence (deploy agent)

Run in order; append the observed output lines under each step.

```bash
# 3.1 Migrations before deploy
npx wrangler d1 migrations apply reeltranscript --remote

# 3.2 Deploy — the script exports NEXT_PUBLIC_BUILD_ENV=production before the build
npm run deploy
# → build log must show the var exported and inlined into the client bundle

# 3.3 Table exists in production D1
npx wrangler d1 execute reeltranscript --remote \
  --command "SELECT name FROM sqlite_master WHERE type='table' AND name='shipsite_events'"
```

Expected: 3.2's build log shows `NEXT_PUBLIC_BUILD_ENV=production`; 3.3
returns exactly one row (`shipsite_events`).

## 4. Live re-verification against https://reeltranscript.com (runtime/deploy agent)

- ⏳ 4.1 Home page, within 3 s of load: `document` contains a script whose
  `src` starts with `https://www.clarity.ms/tag/`, a script loaded from
  `https://www.googletagmanager.com/` (gtag.js and/or gtm.js), and
  `window.dataLayer` exists. Negative check: the preview build still loads
  neither script and creates no measurement `dataLayer`.
- ⏳ 4.2 Events API:

```bash
curl -i -X POST https://reeltranscript.com/api/_site/events \
  -H 'content-type: application/json' \
  -d '{"name":"page_view","path":"/","props":{"source":"fix_prod_stats_qa"}}'
```

  Expected: `HTTP/2 201` and body `{"success":true,"id":"evt_…"}` with the id
  matching `^evt_[0-9a-f]{16}$`.

- ⏳ 4.3 Record landed in D1:

```bash
npx wrangler d1 execute reeltranscript --remote \
  --command "SELECT id, name, path, props, occurred_at FROM shipsite_events WHERE id = '<id from 4.2>'"
```

  Expected: one row with `name = page_view`, `path = /`, `props` containing
  `"source":"fix_prod_stats_qa"`, `occurred_at` at request time.

- ⏳ 4.4 CSP header on `GET /`: the measurement domains match §1 exactly —
  nothing added or removed versus the pre-change header.
- ⏳ 4.5 Regression spot-check, same deploy: `/` resolves and completes a
  smoke transcription without measurement errors breaking the flow; `/tools`
  plus one tool page, one blog post, `/instagram-transcript-generator`, and
  one redirect (`/tiktok-to-text` → `/tools/audio-extractor`) all render
  with no new console errors versus before the deploy.

## 5. Results log (append-only)

| Step | Result | Evidence line |
|------|--------|---------------|
| Static review (§1) | ✅ pass, see above | this document |
| repository CI check (§2) | pending runtime | — |
| D1 migration + production deploy (§3.1–3.3) | pending deploy agent | — |
| Live tags + events API + D1 row (§4.1–4.3) | pending deploy agent | — |
| CSP + regression spot-check (§4.4–4.5) | pending deploy agent | — |
