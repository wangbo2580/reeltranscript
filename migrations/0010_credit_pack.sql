-- 0010_credit_pack · auditable one-time transcription minute credits.
-- Transcript/audio content is never stored. Credit jobs retain only entitlement
-- metadata needed to authorize the included translation and subtitle exports.

ALTER TABLE orders ADD COLUMN provider_transaction_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_transaction ON orders (provider_transaction_id);

CREATE TABLE IF NOT EXISTS credit_grants (
  id                    TEXT PRIMARY KEY,
  user_id               TEXT NOT NULL,
  order_request_id      TEXT NOT NULL UNIQUE,
  provider_order_id     TEXT UNIQUE,
  product_id            TEXT NOT NULL,
  purchased_minutes     INTEGER NOT NULL CHECK (purchased_minutes > 0),
  remaining_minutes     INTEGER NOT NULL CHECK (remaining_minutes >= 0),
  status                TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'refunded', 'disputed', 'expired')),
  expires_at            TEXT NOT NULL,
  created_at            TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  updated_at            TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);
CREATE INDEX IF NOT EXISTS idx_credit_grants_available
  ON credit_grants (user_id, status, expires_at, created_at);

CREATE TABLE IF NOT EXISTS credit_reservations (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL,
  reserved_minutes INTEGER NOT NULL CHECK (reserved_minutes >= 0),
  status          TEXT NOT NULL DEFAULT 'reserved'
    CHECK (status IN ('reserved', 'consumed', 'released')),
  created_at      TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  updated_at      TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);
CREATE INDEX IF NOT EXISTS idx_credit_reservations_user
  ON credit_reservations (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS credit_reservation_allocations (
  reservation_id TEXT NOT NULL,
  grant_id       TEXT NOT NULL,
  minutes        INTEGER NOT NULL CHECK (minutes > 0),
  PRIMARY KEY (reservation_id, grant_id)
);

CREATE TABLE IF NOT EXISTS credit_jobs (
  id               TEXT PRIMARY KEY,
  user_id          TEXT NOT NULL,
  reservation_id   TEXT NOT NULL UNIQUE,
  billed_minutes   INTEGER NOT NULL CHECK (billed_minutes > 0),
  translation_used INTEGER NOT NULL DEFAULT 0 CHECK (translation_used IN (0, 1)),
  created_at       TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);
CREATE INDEX IF NOT EXISTS idx_credit_jobs_user ON credit_jobs (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS credit_ledger (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL,
  grant_id        TEXT,
  reservation_id  TEXT,
  order_request_id TEXT,
  delta_minutes   INTEGER NOT NULL,
  event_type      TEXT NOT NULL
    CHECK (event_type IN ('purchase', 'reserve', 'release', 'consume', 'refund', 'dispute', 'expire')),
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at      TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);
CREATE INDEX IF NOT EXISTS idx_credit_ledger_user ON credit_ledger (user_id, created_at DESC);
