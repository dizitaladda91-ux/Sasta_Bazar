import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('README documents the production runtime environment and Supabase pooler ports', async () => {
  const [readme, runtimeEnv] = await Promise.all([
    readFile(new URL('../../README.md', import.meta.url), 'utf8'),
    readFile(new URL('./runtimeEnv.js', import.meta.url), 'utf8')
  ]);
  for (const variable of [
    'DATABASE_URL', 'JWT_SECRET', 'TWO_FACTOR_ENCRYPTION_KEY', 'STRIPE_SECRET_KEY',
    'STRIPE_WEBHOOK_SECRET', 'STRIPE_PUBLISHABLE_KEY', 'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY',
    'NEXT_PUBLIC_SITE_URL', 'ALLOWED_ORIGINS', 'CRON_SECRET', 'UPSTASH_REDIS_REST_URL',
    'UPSTASH_REDIS_REST_TOKEN', 'REDIS_URL', 'SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'
  ]) {
    assert.ok(runtimeEnv.includes(variable), `${variable} should be in runtimeEnv`);
    assert.ok(readme.includes(`\`${variable}\``), `${variable} should be documented`);
  }
  assert.match(readme, /Transaction pooler[^\n]*6543/i);
  assert.match(readme, /port \*\*5432\*\* only for local scripts and migrations/i);
});
