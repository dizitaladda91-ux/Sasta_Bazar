ALTER TABLE users ADD COLUMN IF NOT EXISTS last_used_totp_counter BIGINT;
