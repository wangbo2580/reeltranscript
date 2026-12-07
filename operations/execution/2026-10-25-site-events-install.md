# ReelTranscript site_events install — 2026-10-25

Status: `NOT_EXECUTED / RUNBOOK_DOCUMENTED`. This document records the exact release steps, commands, and evidence lines for installing first-party site measurement (`shipsite_events`, `POST /api/_site/events`). No migration, deployment, or live request was performed while writing it; each step below must be executed and its evidence line filled in before the change acceptance is claimed.

## Prior state at pinned base `afcd365ddc54`

- `migrations/0012_site_events.sql` is present and creates `shipsite_events` (`id` = `'evt_'` + 16 lowercase hex, `name`, `path`, nullable `props` JSON string, `occurred_at` default `CURRENT_TIMESTAMP`) plus `idx_shipsite_events_name_occurred (name, occurred_at DESC)`.
- The route `POST /api/_site/events` and the single report helper are integrated on the change branch (`995a83d5ea04`, `3f0225c66211` → integration commits `e8412f579062`, `afcd365ddc54`). Per the plan's Events contract, page_view and the plan's key events are reported through that one helper at the moment each action happens, never on page load.
- The live production site currently answers 404 on `POST /api/_site/events`, so no visits or key actions are recorded. This runbook exists to close that gap.

## Step 1 — Pre-release checks (required gates)

```bash
npm run check
```

Expected: typecheck, lint, Node tests, Vitest tests, and the Next production build pass. The repository CI `shipsite-check` must also pass. Evidence line:

- `[ ]` `npm run check` and CI `shipsite-check` passed on the integrated change branch. The QA data lines confirm the events route is present and the code reads `analyticsTags`.

## Step 2 — Apply D1 migration 0012 to preview and production

```bash
npx wrangler d1 migrations apply reeltranscript --remote
```

This applies all pending migrations up to `0012_site_events` to the remote `reeltranscript` D1 database (binding `DB`). If preview and production use separate environments or databases, run the same apply for each and record both. Evidence lines:

- `[ ]` Preview D1: migration list shows `0012_site_events` applied, no pending migrations remain.
- `[ ]` Production D1: migration list shows `0012_site_events` applied, no pending migrations remain.

## Step 3 — Verify the table exists in both environments

```bash
npx wrangler d1 execute reeltranscript --remote \
  --command "SELECT name FROM sqlite_master WHERE type='table' AND name='shipsite_events'"
```

Expected: one row, `shipsite_events`. Evidence lines:

- `[ ]` Preview D1: `shipsite_events` present.
- `[ ]` Production D1: `shipsite_events` present.

## Step 4 — Deploy the release to preview, then production

```bash
npx opennextjs-cloudflare build
npm run deploy
```

Record the Cloudflare Worker Version ID for each deployment. Do not read, change, or rotate any secret. No product, price, webhook, or billing configuration is part of this release. Evidence lines:

- `[ ]` Preview deployment version ID recorded; `POST /api/_site/events` no longer answers 404 on the preview URL.
- `[ ]` Production deployment version ID recorded and at 100% traffic on `reeltranscript.com` and `www.reeltranscript.com`.

## Step 5 — Post-deploy live verification

1. `POST https://reeltranscript.com/api/_site/events` with a valid event payload. Expected: HTTP 2xx (not 404). Invalid or unsigned payloads should be rejected per the route's validation.
2. Visit the live home page `https://reeltranscript.com/` in a browser with zero captured console errors. The page must report `page_view` through the helper at the moment of the visit, not on page load.
3. Confirm the write landed:

```bash
npx wrangler d1 execute reeltranscript --remote \
  --command "SELECT id, name, path, occurred_at FROM shipsite_events ORDER BY occurred_at DESC LIMIT 5"
```

Expected: the most recent row is `name='page_view'`, `path='/'`, `id` prefixed `evt_`. Evidence lines:

- `[ ]` Live `POST /api/_site/events` answered 2xx.
- `[ ]` Live home page visit wrote a `page_view` row to `shipsite_events` in production D1.
- `[ ]` No URL, transcript, user id, email, or raw IP stored in `props` (privacy contract of `0012_site_events.sql` holds).

## Boundaries

- Change acceptance is `The live home page loads site_events (Shipsite reads it after the release)` — only verified after Shipsite's post-release read, not by this runbook alone.
- Nothing else changes: no D1 data backfill, no schema beyond 0012, no secret values, no billing products, no traffic or acquisition claims inferred from this measurement install.
- If Shipsite's post-release read still finds the route missing or the page not reporting `page_view`, do not edit the schema again; diagnose the deployed route/helper code on the release branch first and append a correction entry to the operations log.
