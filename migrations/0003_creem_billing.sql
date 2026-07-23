-- 0003_creem_billing · switch billing provider PayPal → Creem (Merchant of Record).
-- Legacy paypal_* columns are kept nullable (no live data yet). Provider-neutral
-- columns are added so orders/subscriptions describe any provider going forward.

-- ── users: Creem customer id for the Customer Portal ─────────────────────────
ALTER TABLE users ADD COLUMN creem_customer_id TEXT;

-- ── orders: provider-neutral payment audit ──────────────────────────────────
ALTER TABLE orders ADD COLUMN provider              TEXT;    -- 'creem'
ALTER TABLE orders ADD COLUMN mode                  TEXT;    -- 'test' | 'prod'
ALTER TABLE orders ADD COLUMN request_id            TEXT;    -- our idempotency id
ALTER TABLE orders ADD COLUMN provider_checkout_id  TEXT;
ALTER TABLE orders ADD COLUMN provider_order_id     TEXT;
ALTER TABLE orders ADD COLUMN provider_customer_id  TEXT;
ALTER TABLE orders ADD COLUMN provider_subscription_id TEXT;
ALTER TABLE orders ADD COLUMN product_id            TEXT;
ALTER TABLE orders ADD COLUMN amount                INTEGER; -- minor units
ALTER TABLE orders ADD COLUMN currency              TEXT;
ALTER TABLE orders ADD COLUMN updated_at            TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_request      ON orders (request_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_checkout     ON orders (provider_checkout_id);

-- ── subscriptions: one row per Creem subscription (status source of truth) ───
CREATE TABLE IF NOT EXISTS subscriptions (
  id                 TEXT PRIMARY KEY,             -- Creem subscription id
  user_id            TEXT NOT NULL,
  provider           TEXT NOT NULL DEFAULT 'creem',
  mode               TEXT,
  plan               TEXT NOT NULL,                -- 'monthly' | 'annual'
  status             TEXT NOT NULL,                -- active|trialing|scheduled_cancel|past_due|canceled|paused|unpaid
  current_period_end TEXT,                         -- ISO 8601
  scheduled_cancel   INTEGER NOT NULL DEFAULT 0,
  customer_id        TEXT,
  product_id         TEXT,
  last_event_at      TEXT,                         -- event created_at (ISO); ordering guard
  created_at         TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  updated_at         TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions (user_id);

-- ── webhook_events: richer state machine (extend existing table) ─────────────
-- The claim is NOT a hard lock — handlers are idempotent upserts, so a duplicate
-- or out-of-order delivery is safe. A row stuck in 'processing' can be re-claimed;
-- only 'processed' short-circuits. A DB failure returns non-2xx so Creem retries.
ALTER TABLE webhook_events ADD COLUMN event_type   TEXT;
ALTER TABLE webhook_events ADD COLUMN status       TEXT;    -- 'processing' | 'processed' | 'failed'
ALTER TABLE webhook_events ADD COLUMN attempts     INTEGER NOT NULL DEFAULT 0;
ALTER TABLE webhook_events ADD COLUMN last_error   TEXT;
ALTER TABLE webhook_events ADD COLUMN updated_at   TEXT;
ALTER TABLE webhook_events ADD COLUMN processed_at TEXT;
