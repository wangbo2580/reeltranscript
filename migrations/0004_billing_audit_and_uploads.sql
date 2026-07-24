-- Converge the richer local billing audit flow onto the provider-neutral tables
-- introduced by 0003, and add tracked ownership/TTL for temporary R2 uploads.

ALTER TABLE subscriptions ADD COLUMN canceled_at TEXT;

CREATE INDEX IF NOT EXISTS idx_subscriptions_customer
  ON subscriptions (customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_provider_subscription
  ON orders (provider_subscription_id);

CREATE TABLE IF NOT EXISTS upload_objects (
  object_key TEXT PRIMARY KEY,
  owner_hash TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);
CREATE INDEX IF NOT EXISTS idx_upload_objects_expires
  ON upload_objects (expires_at);
