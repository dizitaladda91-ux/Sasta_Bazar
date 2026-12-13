ALTER TABLE coupons ADD COLUMN IF NOT EXISTS restricted_email TEXT;
ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;
ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS verification_token_hash TEXT;
ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS verification_expires_at TIMESTAMPTZ;

-- Retire the shared promotional code and detach it from imported subscriber rows.
UPDATE coupons SET is_active=FALSE WHERE code='WELCOME10';
UPDATE subscribers SET coupon_id=NULL,coupon_code=''
WHERE coupon_id IN (SELECT id FROM coupons WHERE code='WELCOME10');
