# events-route-install

Landing record for the `/api/_site/events` route and the `shipsite_events`
table: what lives in the repository and how it is applied.

## Route (src/app/api/_site/events/route.ts)

- POST: same-origin check, 4 KB body cap, payload validation in
  `src/server/site-events.ts` (snake_case name, bounded props, optional
  16-hex sid), refuses the server-only payment names (`purchase`, `refund`,
  `checkout_started`, `checkout_completed`) with a 400, rate-limits per
  visitor (`x-shipsite-qa-visit` header when present, else the edge client
  IP), then inserts one `shipsite_events` row into the D1 binding `DB`.
  Row ids are `evt_` + 16 lowercase hex and `occurred_at` is Worker-stamped.
  A write that cannot land is logged and answered 202 — the endpoint never
  throws a 5xx at the page, the QA probe, or the keepalive beacon.
- GET: the owner's panel feed — the most recent rows, newest first, bounded
  with `?limit=` (1-200, default 50) and an optional `?name=` filter;
  same-origin for browser callers; any read failure degrades to an empty
  list, never a 5xx.
- Retention: rows older than 90 days are deleted lazily from the write path
  (`pruneOldSiteEvents`, self-sampling, error-swallowing).

## Migrations

- `migrations/0012_site_events.sql` — creates `shipsite_events` (id, name,
  path, props, occurred_at) plus the `(name, occurred_at)` index.
- `migrations/0013_site_events_fix.sql` — adds `sid` and the `occurred_at`
  index.
- `migrations/0014_site_events_landing.sql` — idempotent full-contract
  landing migration (table with sid + both indexes), so a single run of
  `npx wrangler d1 migrations apply reeltranscript --remote` leaves the table
  complete whether or not 0012/0013 were applied.

## Client wiring

`src/lib/site-events.ts` POSTs to `/api/_site/events` — the same path this
route serves — so reported events land in `shipsite_events` once deployed.
