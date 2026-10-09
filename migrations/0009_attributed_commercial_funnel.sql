-- Add privacy-safe first-touch dimensions without storing URLs, queries, user IDs,
-- emails, referrers or free-form values. Existing operational_funnel stays intact
-- for historical reports; new code dual-writes bounded attribution aggregates.

ALTER TABLE orders ADD COLUMN traffic_class TEXT NOT NULL DEFAULT 'natural'
  CHECK (traffic_class IN ('natural', 'release_qa', 'synthetic'));
ALTER TABLE orders ADD COLUMN source_class TEXT NOT NULL DEFAULT 'direct'
  CHECK (source_class IN ('chatgpt', 'google', 'bing', 'direct', 'referral', 'other'));
ALTER TABLE orders ADD COLUMN landing_family TEXT NOT NULL DEFAULT 'other'
  CHECK (landing_family IN (
    'home', 'transcript', 'script_extractor', 'subtitle', 'translator',
    'audio_extractor', 'batch', 'library', 'account', 'content', 'utility', 'other'
  ));

CREATE TABLE IF NOT EXISTS operational_funnel_attributed (
  day            TEXT NOT NULL,
  platform       TEXT NOT NULL,
  provider       TEXT NOT NULL,
  login_state    TEXT NOT NULL,
  workflow_mode  TEXT NOT NULL,
  event          TEXT NOT NULL,
  outcome        TEXT NOT NULL,
  reason         TEXT NOT NULL DEFAULT 'none',
  traffic_class  TEXT NOT NULL,
  source_class   TEXT NOT NULL,
  landing_family TEXT NOT NULL,
  event_count     INTEGER NOT NULL DEFAULT 0,
  duration_ms     INTEGER NOT NULL DEFAULT 0,
  updated_at      TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  PRIMARY KEY (
    day, platform, provider, login_state, workflow_mode, event, outcome, reason,
    traffic_class, source_class, landing_family
  )
);

CREATE INDEX IF NOT EXISTS idx_operational_funnel_attributed_day_event
  ON operational_funnel_attributed (
    day, event, traffic_class, source_class, landing_family
  );
