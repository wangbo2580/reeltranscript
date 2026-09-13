-- Preserve the provider payment state while tracking whether a shopper has
-- disengaged from an otherwise still-payable checkout. A checkout can be
-- locally "abandoned" for recovery purposes while orders.status remains
-- provider-authoritative ('pending' until Creem completes or expires it).

ALTER TABLE orders ADD COLUMN provider_checkout_url TEXT;
ALTER TABLE orders ADD COLUMN checkout_engagement_status TEXT NOT NULL DEFAULT 'open'
  CHECK (checkout_engagement_status IN ('open', 'abandoned', 'converted', 'expired', 'failed'));
ALTER TABLE orders ADD COLUMN checkout_last_activity_at TEXT;
ALTER TABLE orders ADD COLUMN checkout_resume_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN abandoned_at TEXT;
ALTER TABLE orders ADD COLUMN abandonment_reason TEXT CHECK (abandonment_reason IN (
  'tax_or_total', 'payment_method', 'payment_verification', 'checkout_trust',
  'price_or_value', 'not_ready', 'technical_error', 'other'
));
ALTER TABLE orders ADD COLUMN abandonment_feedback_at TEXT;

UPDATE orders
   SET checkout_engagement_status = CASE
         WHEN status = 'completed' THEN 'converted'
         WHEN status = 'failed' THEN 'failed'
         WHEN status = 'expired' THEN 'expired'
         ELSE 'open'
       END,
       checkout_last_activity_at = COALESCE(updated_at, created_at)
 WHERE provider = 'creem';

CREATE INDEX IF NOT EXISTS idx_orders_checkout_recovery
  ON orders (user_id, provider, status, checkout_engagement_status, checkout_last_activity_at DESC);
