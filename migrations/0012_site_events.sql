-- 0012_site_events · first-party site measurement for Shipsite.
-- One row per reported event; every write goes through src/server/site-events.ts
-- at the moment the action happens. props is a bounded JSON object and never
-- stores URLs, transcripts, user ids, emails, or raw IPs.

CREATE TABLE IF NOT EXISTS shipsite_events (
  id          TEXT PRIMARY KEY,                        -- 'evt_' + 16 lowercase hex
  name        TEXT NOT NULL,                           -- snake_case event name, e.g. 'page_view'
  path        TEXT NOT NULL,                           -- site path without query/hash; '/' fallback
  props       TEXT,                                    -- JSON object string; NULL when empty
  occurred_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_name_occurred
  ON shipsite_events (name, occurred_at DESC);
