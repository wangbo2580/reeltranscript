-- Privacy-safe server funnel aggregates for operational reconciliation.
-- No URL, transcript, user id, email, raw IP, checkout id, or free-form error is stored.

CREATE TABLE IF NOT EXISTS operational_funnel (
  day           TEXT NOT NULL,
  platform      TEXT NOT NULL,
  provider      TEXT NOT NULL,
  login_state   TEXT NOT NULL,
  workflow_mode TEXT NOT NULL,
  event          TEXT NOT NULL,
  outcome        TEXT NOT NULL,
  reason         TEXT NOT NULL DEFAULT 'none',
  event_count    INTEGER NOT NULL DEFAULT 0,
  duration_ms    INTEGER NOT NULL DEFAULT 0,
  updated_at     TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  PRIMARY KEY (
    day, platform, provider, login_state, workflow_mode, event, outcome, reason
  )
);

CREATE INDEX IF NOT EXISTS idx_operational_funnel_day_event
  ON operational_funnel (day, event);
