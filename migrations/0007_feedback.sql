-- Durable, privacy-bounded product feedback.
-- The raw client IP, source video URL, transcript text, and payment details are never stored.

CREATE TABLE IF NOT EXISTS feedback_submissions (
  id            TEXT PRIMARY KEY,
  user_id       TEXT REFERENCES users(id) ON DELETE SET NULL,
  category      TEXT NOT NULL CHECK (category IN (
    'transcript_quality', 'translation_quality', 'product_idea', 'service_request',
    'account_or_billing', 'bug', 'other'
  )),
  sentiment     INTEGER CHECK (sentiment IN (-1, 1)),
  reason        TEXT,
  message       TEXT,
  reply_email   TEXT,
  follow_up_consent INTEGER NOT NULL DEFAULT 0 CHECK (follow_up_consent IN (0, 1)),
  follow_up_status TEXT NOT NULL DEFAULT 'not_requested' CHECK (follow_up_status IN ('not_requested', 'consented', 'contacted', 'closed')),
  usage_frequency TEXT CHECK (usage_frequency IN ('once', 'monthly', 'weekly', 'daily')),
  value_signal  TEXT CHECK (value_signal IN ('would_try', 'regular_need', 'would_pay')),
  source        TEXT NOT NULL,
  page_path     TEXT NOT NULL,
  workflow_mode TEXT NOT NULL,
  platform      TEXT NOT NULL,
  plan          TEXT NOT NULL CHECK (plan IN ('anonymous', 'free', 'pro')),
  locale        TEXT,
  viewport      TEXT,
  status        TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'planned', 'shipped', 'declined', 'resolved', 'closed')),
  created_at    TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  resolved_at   TEXT
);

CREATE INDEX IF NOT EXISTS idx_feedback_created
  ON feedback_submissions (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_status_category
  ON feedback_submissions (status, category, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_user
  ON feedback_submissions (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_discovery
  ON feedback_submissions (category, value_signal, usage_frequency, created_at DESC);

CREATE TABLE IF NOT EXISTS feedback_rate_limit (
  ip_hash    TEXT NOT NULL,
  window_key TEXT NOT NULL,
  count      INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  PRIMARY KEY (ip_hash, window_key)
);
CREATE INDEX IF NOT EXISTS idx_feedback_rate_limit_updated
  ON feedback_rate_limit (updated_at);
