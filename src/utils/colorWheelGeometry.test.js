import test from 'node:test';
import assert from 'node:assert/strict';
import { wedgePath } from './colorWheelGeometry.js';

test('creates a closed annular path for a single full-circle wedge', () => {
  const path = wedgePath(-180, 180);
  assert.equal((path.match(/ A/g) || []).length, 4);
  assert.ok(path.endsWith('Z'));
  assert.doesNotMatch(path, /NaN|Infinity/);
});

test('creates finite wedge geometry for a multi-colour wheel', () => {
  const path = wedgePath(-180 / 7, 180 / 7);
  assert.match(path, /^M/);
  assert.ok(path.endsWith('Z'));
  assert.doesNotMatch(path, /NaN|Infinity/);
});
