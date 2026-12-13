import test from 'node:test';
import assert from 'node:assert/strict';
import { refundLatePayment } from './stripe-webhook.js';

test('late payment refund is idempotent for duplicate deliveries', async () => {
  const refundsByKey = new Map();
  let refundCount = 0;
  let noticeCount = 0;
  const stripe = {
    refunds: {
      async create(params, options) {
        if (!refundsByKey.has(options.idempotencyKey)) {
          refundCount += 1;
          refundsByKey.set(options.idempotencyKey, { id: 're_late', amount: params.amount });
        }
        return refundsByKey.get(options.idempotencyKey);
      }
    }
  };
  const persisted = new Set();
  const persist = async (_order, _refund, amount) => {
    if (persisted.has('SB-LATE')) return false;
    persisted.add('SB-LATE');
    assert.equal(amount, 12.34);
    return true;
  };
  const order = {
    id: 17,
    order_ref: 'SB-LATE',
    customer_name: 'Buyer',
    customer_email: 'buyer@example.com',
    total: '12.34',
    stripe_payment_intent_id: 'pi_late'
  };

  await refundLatePayment(order, { stripe, persist, notify: async () => { noticeCount += 1; } });
  await refundLatePayment(order, { stripe, persist, notify: async () => { noticeCount += 1; } });

  assert.equal(refundCount, 1);
  assert.equal(noticeCount, 1);
});
