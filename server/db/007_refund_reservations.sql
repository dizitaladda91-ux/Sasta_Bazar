ALTER TABLE order_refunds
  ALTER COLUMN stripe_refund_id DROP NOT NULL;

ALTER TABLE order_refunds
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'succeeded';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'order_refunds_status_check'
  ) THEN
    ALTER TABLE order_refunds
      ADD CONSTRAINT order_refunds_status_check CHECK (status IN ('pending', 'succeeded'));
  END IF;
END
$$;
