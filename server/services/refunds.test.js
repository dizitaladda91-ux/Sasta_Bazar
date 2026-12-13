import test from 'node:test';
import assert from 'node:assert/strict';
import { refundBody } from '../validators/index.js';
import { buildRefundIdempotencyKey, createRefundProcessor, issueOrderRefund } from './refunds.js';

test('refund requests use distinct idempotency keys for separate admin requests', () => {
  assert.equal(buildRefundIdempotencyKey('SB-ORDER', 'request-000000000001'), 'refund-SB-ORDER-request-000000000001');
  assert.notEqual(
    buildRefundIdempotencyKey('SB-ORDER', 'request-000000000001'),
    buildRefundIdempotencyKey('SB-ORDER', 'request-000000000002')
  );
});

test('missing requestId is rejected by both validation and the refund service', async () => {
  assert.equal(refundBody.safeParse({ amount: 2 }).success, false);
  assert.deepEqual(await issueOrderRefund('SB-UNKNOWN', { amount: 2 }), {
    error: { status: 400, message: 'A valid refund requestId is required.' }
  });
});

function createConcurrentRefundFixture(totalPence) {
  const order = { order_ref: 'SB-CONCURRENT', payment_status: 'Paid', stripe_payment_intent_id: 'pi_test' };
  const reservations = new Map();
  let lock = Promise.resolve();
  let stripeCalls = 0;
  const processRefund = createRefundProcessor({
    getOrder: async () => order,
    reserve: async (_order, key, requested) => {
      let unlock;
      const previous = lock;
      lock = new Promise((resolve) => { unlock = resolve; });
      await previous;
      try {
        const existing = reservations.get(key);
        if (existing) return { duplicate: true, amount: existing / 100, pending: true };
        const pending = [...reservations.values()].reduce((sum, value) => sum + value, 0);
        const amountPence = requested ?? totalPence - pending;
        if (amountPence <= 0 || amountPence > totalPence - pending) {
          return { error: { status: 400, message: 'Refund amount must be greater than zero and no more than the remaining balance.' } };
        }
        reservations.set(key, amountPence);
        return { amountPence };
      } finally {
        unlock();
      }
    },
    createStripeRefund: async (_order, amountPence) => {
      stripeCalls += 1;
      await new Promise((resolve) => setTimeout(resolve, 5));
      return { id: `re_${stripeCalls}`, amount: amountPence };
    },
    markSucceeded: async (_order, _key, refund, amountPence) => ({ refundId: refund.id, amount: amountPence / 100 }),
    releaseReservation: async (_order, key) => reservations.delete(key)
  });
  return { processRefund, get stripeCalls() { return stripeCalls; } };
}

test('concurrent refunds that exceed the remaining total reserve only one request', async () => {
  const fixture = createConcurrentRefundFixture(10000);
  const [one, two] = await Promise.all([
    fixture.processRefund('SB-CONCURRENT', { requestId: 'refund-request-0001', amount: 60 }),
    fixture.processRefund('SB-CONCURRENT', { requestId: 'refund-request-0002', amount: 60 })
  ]);
  assert.equal([one, two].filter((result) => !result.error).length, 1);
  assert.equal(fixture.stripeCalls, 1);
});

test('two equal partial refunds execute when their combined amount fits the order', async () => {
  const fixture = createConcurrentRefundFixture(10000);
  const results = await Promise.all([
    fixture.processRefund('SB-CONCURRENT', { requestId: 'refund-request-0001', amount: 50 }),
    fixture.processRefund('SB-CONCURRENT', { requestId: 'refund-request-0002', amount: 50 })
  ]);
  assert.equal(results.filter((result) => !result.error).length, 2);
  assert.equal(fixture.stripeCalls, 2);
});
