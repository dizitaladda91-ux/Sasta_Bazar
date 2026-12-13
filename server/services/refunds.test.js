import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRefundIdempotencyKey } from './refunds.js';

test('refund requests use distinct idempotency keys for separate admin requests', () => {
  assert.equal(buildRefundIdempotencyKey('SB-ORDER', 'request-000000000001'), 'refund-SB-ORDER-request-000000000001');
  assert.notEqual(
    buildRefundIdempotencyKey('SB-ORDER', 'request-000000000001'),
    buildRefundIdempotencyKey('SB-ORDER', 'request-000000000002')
  );
});
