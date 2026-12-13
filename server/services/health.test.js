import test from 'node:test';
import assert from 'node:assert/strict';
import { getHealthStatus } from './health.js';

test('health status is healthy only when both database and Redis answer', () => {
  assert.deepEqual(getHealthStatus({ database: 'ok', redis: 'ok' }), {
    status: 'ok', checks: { database: 'ok', redis: 'ok' }
  });
  assert.deepEqual(getHealthStatus({ database: 'error', redis: 'ok' }), {
    status: 'degraded', checks: { database: 'error', redis: 'ok' }
  });
});
