import test from 'node:test';
import assert from 'node:assert/strict';
import { validateProductionEnvironment } from './runtimeEnv.js';

const validEnv = {
  DATABASE_URL: 'postgresql://user:secret@db.example/shop',
  JWT_SECRET: 'a'.repeat(40),
  TWO_FACTOR_ENCRYPTION_KEY: 'c'.repeat(40),
  STRIPE_SECRET_KEY: 'sk_live_private',
  STRIPE_WEBHOOK_SECRET: 'whsec_private',
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: 'pk_live_public',
  NEXT_PUBLIC_SITE_URL: 'https://store.example',
  ALLOWED_ORIGINS: 'https://store.example,https://www.store.example',
  CRON_SECRET: 'b'.repeat(40),
  UPSTASH_REDIS_REST_URL: 'https://redis.example',
  UPSTASH_REDIS_REST_TOKEN: 'redis-private',
  SMTP_HOST: 'smtp.gmail.com',
  SMTP_USER: 'store@example.com',
  SMTP_PASS: 'app-password'
};

test('accepts valid production environment without returning secrets in errors', () => {
  assert.equal(validateProductionEnvironment(validEnv).DATABASE_URL, validEnv.DATABASE_URL);
  assert.throws(() => validateProductionEnvironment({ ...validEnv, JWT_SECRET: 'x' }), (error) => {
    assert.match(error.message, /JWT_SECRET/);
    assert.doesNotMatch(error.message, /redis-private|app-password|postgresql/);
    return true;
  });
});

test('trims copied whitespace around production environment values', () => {
  const parsed = validateProductionEnvironment({
    ...validEnv,
    STRIPE_SECRET_KEY: ` \n${validEnv.STRIPE_SECRET_KEY}\t `
  });
  assert.equal(parsed.STRIPE_SECRET_KEY, validEnv.STRIPE_SECRET_KEY);
});

test('accepts valid Stripe restricted API keys for server-side use', () => {
  for (const key of ['rk_test_restricted', 'rk_live_restricted']) {
    assert.equal(validateProductionEnvironment({ ...validEnv, STRIPE_SECRET_KEY: key }).STRIPE_SECRET_KEY, key);
  }
});

test('reports whether Stripe secret is missing or has an invalid format without exposing it', () => {
  assert.throws(() => validateProductionEnvironment({ ...validEnv, STRIPE_SECRET_KEY: '' }),
    /STRIPE_SECRET_KEY \(missing\)/);
  assert.throws(() => validateProductionEnvironment({ ...validEnv, STRIPE_SECRET_KEY: 'pk_live_do_not_log_this' }),
    (error) => {
      assert.match(error.message, /STRIPE_SECRET_KEY \(invalid format/);
      assert.doesNotMatch(error.message, /do_not_log_this/);
      return true;
    });
});

test('requires a complete Redis and email provider configuration', () => {
  assert.throws(() => validateProductionEnvironment({
    ...validEnv,
    UPSTASH_REDIS_REST_TOKEN: '',
    REDIS_URL: '',
    SMTP_HOST: '', SMTP_USER: '', SMTP_PASS: ''
  }), /UPSTASH_REDIS_REST_URL|SMTP_HOST/);
});

test('requires a dedicated 2FA encryption key', () => {
  assert.throws(() => validateProductionEnvironment({ ...validEnv, TWO_FACTOR_ENCRYPTION_KEY: '' }), /TWO_FACTOR_ENCRYPTION_KEY/);
});
