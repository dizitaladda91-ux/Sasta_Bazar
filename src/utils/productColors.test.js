import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeProductColors } from './productColors.js';

test('merges existing and variant colours case-insensitively and idempotently', () => {
  const once = mergeProductColors(['Red', ' Blue '], ['red', 'Green', '']);
  assert.deepEqual(once, ['Red', 'Blue', 'Green']);
  assert.deepEqual(mergeProductColors(once, ['RED', 'green']), once);
});
