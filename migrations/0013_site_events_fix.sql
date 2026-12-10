-- 0013_site_events_fix · finish the shipsite_events row contract (Events plan).
-- Adds the visit-id column the plan defines for the site's event record: sid
-- keeps the page-sent visit id (16 lowercase hex) only when the site measures
-- by session after consent, and stays NULL for anonymous counts. Also adds the
-- standalone occurred_at index for retention pruning and time-range reads;
-- 0012's index already serves name + time lookups.
-- Applied beside the other migrations to preview and production:
--   npx wrangler d1 migrations apply reeltranscript --remote

ALTER TABLE shipsite_events ADD COLUMN sid TEXT;

CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred
  ON shipsite_events (occurred_at);
