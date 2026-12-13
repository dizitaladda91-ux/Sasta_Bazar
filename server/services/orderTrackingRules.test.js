import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesTrackingToken } from './orderTrackingRules.js';

test('tracking access requires the matching high entropy token', () => {
  const token = 'x'.repeat(43);
  assert.equal(matchesTrackingToken(token, token), true);
  assert.equal(matchesTrackingToken(token, 'y'.repeat(43)), false);
  assert.equal(matchesTrackingToken(token, 'short'), false);
  assert.equal(matchesTrackingToken('', ''), false);
});
