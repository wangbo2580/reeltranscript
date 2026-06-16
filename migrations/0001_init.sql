-- ReelTranscript D1 schema · 0001_init
-- Form B (AI tool), NO login. Anonymous IP rate limiting + PayPal license keys.
-- Privacy: we never store audio / video / transcript content (see compliance_report.md).

-- ── Rate limiting (anonymous free tier) ─────────────────────────────────────
-- One row per (hashed IP, time window). window_key is either:
--   'day:YYYY-MM-DD'  → enforces FREE_DAILY_LIMIT (3/day)
--   'hour:YYYY-MM-DDTHH' → enforces ABUSE_HOURLY_LIMIT (20/hour)
-- ip_hash = SHA-256(ip + window_key) — we never store the raw IP (GDPR-friendly).
-- Rows older than 90 days are deleted lazily on write (PP promises 90-day retention).
CREATE TABLE IF NOT EXISTS rate_limit (
  ip_hash    TEXT NOT NULL,
  window_key TEXT NOT NULL,
  count      INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  PRIMARY KEY (ip_hash, window_key)
);
CREATE INDEX IF NOT EXISTS idx_rate_limit_updated ON rate_limit (updated_at);

-- ── Pro orders (PayPal) ─────────────────────────────────────────────────────
-- license_key is what the user pastes into the app to unlock Pro (no login model).
-- UNIQUE constraints on PayPal ids prevent duplicate writes from webhook retries.
CREATE TABLE IF NOT EXISTS orders (
  id                     TEXT PRIMARY KEY,
  license_key            TEXT NOT NULL UNIQUE,
  email                  TEXT,
  plan                   TEXT NOT NULL,                 -- 'monthly' | 'annual' | 'lifetime'
  status                 TEXT NOT NULL DEFAULT 'active',-- 'active' | 'cancelled' | 'expired'
  paypal_subscription_id TEXT UNIQUE,                   -- subscriptions (monthly/annual)
  paypal_order_id        TEXT UNIQUE,                   -- one-time (lifetime)
  created_at             TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  expires_at             TEXT                           -- NULL = lifetime / current period end
);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);

-- ── Per-license monthly quota (Pro = 300/month) ─────────────────────────────
CREATE TABLE IF NOT EXISTS license_usage (
  license_key TEXT NOT NULL,
  month       TEXT NOT NULL,            -- 'YYYY-MM' (UTC)
  count       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (license_key, month)
);

-- ── Webhook idempotency (anti-replay) ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS webhook_events (
  event_id    TEXT PRIMARY KEY,
  received_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);
