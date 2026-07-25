-- Add the Pro monthly minute budget and privacy-safe operational aggregates.
-- No URL, transcript, user id, email, or raw IP is stored in operational_metrics.

ALTER TABLE user_usage
  ADD COLUMN duration_seconds INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS operational_metrics (
  day                     TEXT NOT NULL, -- YYYY-MM-DD UTC
  platform                TEXT NOT NULL, -- tiktok | instagram | facebook | upload
  provider                TEXT NOT NULL, -- tikwm | rapidapi | upload
  resolver_attempts       INTEGER NOT NULL DEFAULT 0,
  resolver_successes      INTEGER NOT NULL DEFAULT 0,
  transcription_attempts  INTEGER NOT NULL DEFAULT 0,
  transcription_successes INTEGER NOT NULL DEFAULT 0,
  duration_seconds        INTEGER NOT NULL DEFAULT 0,
  updated_at              TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  PRIMARY KEY (day, platform, provider)
);

CREATE INDEX IF NOT EXISTS idx_operational_metrics_day
  ON operational_metrics (day);
