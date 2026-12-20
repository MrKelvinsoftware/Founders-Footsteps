-- Founders & Footsteps — additive production hardening migration.
-- Review and run against a STAGING database first. This file does not drop data.

ALTER TABLE IF EXISTS users
  ADD COLUMN IF NOT EXISTS session_version INTEGER NOT NULL DEFAULT 0;

ALTER TABLE IF EXISTS pending_registrations
  ADD COLUMN IF NOT EXISTS attempts INTEGER NOT NULL DEFAULT 0;

ALTER TABLE IF EXISTS otp_codes
  ADD COLUMN IF NOT EXISTS attempts INTEGER NOT NULL DEFAULT 0;

ALTER TABLE IF EXISTS submissions
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS submissions_user_idx ON submissions(user_id);

-- Attach legacy submissions to accounts by normalized email where possible.
UPDATE submissions s
SET user_id = u.id
FROM users u
WHERE s.user_id IS NULL
  AND s.email IS NOT NULL
  AND lower(s.email) = lower(u.email);

CREATE TABLE IF NOT EXISTS marketplace_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  customer_email TEXT NOT NULL,
  customer_first_name TEXT,
  customer_last_name TEXT,
  customer_phone TEXT,
  delivery_region TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  items JSONB NOT NULL,
  subtotal NUMERIC(12,2) NOT NULL,
  shipping NUMERIC(12,2) NOT NULL,
  total NUMERIC(12,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'GHS',
  status TEXT NOT NULL DEFAULT 'reserved',
  expires_at TIMESTAMPTZ NOT NULL,
  payment_verified_at TIMESTAMPTZ,
  stock_restored_at TIMESTAMPTZ,
  submission_id UUID REFERENCES submissions(id) ON DELETE SET NULL,
  authorization_url TEXT,
  access_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE marketplace_reservations ADD COLUMN IF NOT EXISTS idempotency_key TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS marketplace_reservations_idempotency_idx ON marketplace_reservations(idempotency_key) WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS marketplace_reservations_status_expiry_idx
  ON marketplace_reservations(status, expires_at);
CREATE INDEX IF NOT EXISTS marketplace_reservations_user_idx
  ON marketplace_reservations(user_id);

CREATE TABLE IF NOT EXISTS order_status_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  note TEXT,
  changed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  is_customer_visible BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS order_status_events_submission_idx
  ON order_status_events(submission_id, created_at);

CREATE TABLE IF NOT EXISTS rate_limit_buckets (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  reset_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rate_limit_buckets_reset_idx
  ON rate_limit_buckets(reset_at);

CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID REFERENCES submissions(id) ON DELETE CASCADE,
  reference TEXT NOT NULL UNIQUE,
  provider TEXT NOT NULL DEFAULT 'paystack',
  amount NUMERIC(12,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'GHS',
  status TEXT NOT NULL DEFAULT 'pending',
  gateway_response JSONB,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS payments_submission_idx ON payments(submission_id);
CREATE INDEX IF NOT EXISTS payments_status_idx ON payments(status);

-- Remove expired shared rate-limit buckets. Safe to run repeatedly.
DELETE FROM rate_limit_buckets WHERE reset_at < now() - INTERVAL '2 days';
