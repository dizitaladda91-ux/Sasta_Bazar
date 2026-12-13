import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { AUTH_RATE_LIMITS, getAuthIdentityRateLimitKey } from './ratelimit.js';

test('auth rate limits use shared IP and normalized account identity quotas', () => {
  assert.deepEqual(AUTH_RATE_LIMITS, { windowMs: 15 * 60 * 1000, perIp: 20, perIdentity: 10 });
  assert.equal(getAuthIdentityRateLimitKey({ body: { email: 'Buyer@Example.com' } }), 'email:buyer@example.com');
  assert.equal(getAuthIdentityRateLimitKey({ body: { uid: 'USR-1001' } }), 'identity:usr-1001');
  const challengeToken = jwt.sign({ sub: 'USR-1001' }, 'test-secret');
  assert.equal(getAuthIdentityRateLimitKey({ body: { challengeToken } }), 'identity:usr-1001');
});

test('Redis rate limit store increments with one atomic EVAL operation and decrements', async () => {
  process.env.UPSTASH_REDIS_REST_URL = 'https://redis.example';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token';
  const commands = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, options) => {
    commands.push(JSON.parse(options.body));
    const result = commands.length === 1 ? 3 : 2;
    return { ok: true, json: async () => ({ result }) };
  };
  try {
    const { createRedisRateLimitStore } = await import('./ratelimit.js');
    const store = createRedisRateLimitStore('test', 60_000);
    const result = await store.increment('client');
    await store.decrement('client');
    assert.equal(result.totalHits, 3);
    assert.equal(commands.length, 3);
    assert.equal(commands[0][0], 'EVAL');
    assert.equal(commands[1][0], 'PTTL');
    assert.equal(commands[2][0], 'EVAL');
    assert.match(commands[2][1], /DECR/);
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
  }
});
