import test from 'node:test';
import assert from 'node:assert/strict';
import { upstashHttpError } from './upstashHttpError.js';

test('Upstash authorization failures point to URL, token, and write permissions', () => {
  assert.match(upstashHttpError(403).message, /URL and read\/write token belong to the same database/);
  assert.match(upstashHttpError(401).message, /authentication or command permission denied/);
});

test('other Upstash HTTP errors keep their status without exposing response data', () => {
  assert.equal(upstashHttpError(429).message, 'Upstash HTTP 429');
});
