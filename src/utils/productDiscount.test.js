import test from 'node:test';
import assert from 'node:assert/strict';
import { getDiscountPercent } from './productDiscount.js';

test('calculates the badge percentage from a real higher compare-at price', () => {
  assert.equal(getDiscountPercent(50, 100), 50);
  assert.equal(getDiscountPercent(75, 100), 25);
});

test('hides discounts without a valid higher compare-at price', () => {
  assert.equal(getDiscountPercent(50, null), 0);
  assert.equal(getDiscountPercent(50, 50), 0);
  assert.equal(getDiscountPercent(50, 40), 0);
  assert.equal(getDiscountPercent(50, 'invalid'), 0);
});
