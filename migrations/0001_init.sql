-- ReelTranscript D1 schema · 0001_init
-- Hybrid model: Free = anonymous (IP rate limit). Pro = Google login + PayPal,
-- tied to a user account. We never store audio / video / transcript content.

-- ── Users (Google OAuth) — Pro entitlement lives here ───────────────────────
CREATE TABLE IF NOT EXISTS users (
  id              TEXT PRIMARY KEY,
  google_sub      TEXT NOT NULL UNIQUE,           -- Google's stable subject id
  email           TEXT,
  name            TEXT,
  plan            TEXT NOT NULL DEFAULT 'free',    -- 'free' | 'pro'
  plan_kind       TEXT,                            -- 'monthly' | 'annual' | 'lifetime'
  plan_expires_at TEXT,                            -- NULL = free or lifetime; else period end (ISO)
  created_at      TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- ── Rate limiting (anonymous free tier) ─────────────────────────────────────
-- ip_hash = SHA-256(ip + window_key); raw IP is never stored. window_key is
-- 'day:YYYY-MM-DD' (FREE_DAILY_LIMIT) or 'hour:YYYY-MM-DDTHH' (abuse cap).
-- Rows older than 90 days are deleted lazily on write (PP retention promise).
CREATE TABLE IF NOT EXISTS rate_limit (
  ip_hash    TEXT NOT NULL,
  window_key TEXT NOT NULL,
  count      INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  PRIMARY KEY (ip_hash, window_key)
);
CREATE INDEX IF NOT EXISTS idx_rate_limit_updated ON rate_limit (updated_at);

-- ── Per-user monthly quota (Pro = 300/month) ────────────────────────────────
CREATE TABLE IF NOT EXISTS user_usage (
  user_id TEXT NOT NULL,
  month   TEXT NOT NULL,                 -- 'YYYY-MM' (UTC)
  count   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, month)
);

-- ── Orders (audit + ties PayPal payment → user) ─────────────────────────────
-- UNIQUE on PayPal ids makes webhook retries idempotent.
CREATE TABLE IF NOT EXISTS orders (
  id                     TEXT PRIMARY KEY,
  user_id                TEXT,
  plan                   TEXT NOT NULL,                 -- 'monthly' | 'annual' | 'lifetime'
  status                 TEXT NOT NULL DEFAULT 'active',-- 'active' | 'cancelled' | 'expired'
  paypal_subscription_id TEXT UNIQUE,
  paypal_order_id        TEXT UNIQUE,
  created_at             TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  expires_at             TEXT
);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders (user_id);

-- ── Webhook idempotency (anti-replay) ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS webhook_events (
  event_id    TEXT PRIMARY KEY,
  received_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);
