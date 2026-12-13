import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldMarkCheckoutSessionPaid } from './stripeWebhookRules.js';

test('only treats paid checkout sessions as settled', () => {
  assert.equal(shouldMarkCheckoutSessionPaid({ payment_status: 'paid' }), true);
  assert.equal(shouldMarkCheckoutSessionPaid({ payment_status: 'unpaid' }), false);
  assert.equal(shouldMarkCheckoutSessionPaid({ payment_status: 'no_payment_required' }), false);
});
