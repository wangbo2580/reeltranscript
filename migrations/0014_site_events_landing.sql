-- 0014_site_events_landing · land the shipsite_events table in the bound D1 (DB).
-- POST /api/_site/events persists through src/server/site-events.ts into the
-- D1 database bound as DB in wrangler.jsonc. This is the self-healing landing
-- migration for that table: it creates the full row contract when the table is
-- missing and is a no-op when 0012/0013 already created it, so a single run of
--   npx wrangler d1 migrations apply reeltranscript --remote
-- leaves preview and production with a working event record in every state.
-- Row contract: id 'evt_' + 16 lowercase hex (Worker-generated, never client
-- input), snake_case name, site path, bounded JSON props string, Worker-stamped
-- occurred_at, and the page-sent visit id (sid) which stays NULL unless the
-- site measures by session after consent.

CREATE TABLE IF NOT EXISTS shipsite_events (
  id          TEXT PRIMARY KEY,                          -- 'evt_' + 16 lowercase hex
  name        TEXT NOT NULL,                             -- snake_case event name, e.g. 'page_view'
  path        TEXT NOT NULL,                             -- site path without query/hash; '/' fallback
  props       TEXT,                                      -- JSON object string; NULL when empty
  occurred_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP), -- Worker ISO time
  sid         TEXT                                       -- visit id in session mode; NULL otherwise
);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_name_occurred
  ON shipsite_events (name, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred
  ON shipsite_events (occurred_at);
