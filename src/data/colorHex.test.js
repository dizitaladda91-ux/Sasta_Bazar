import test from 'node:test';
import assert from 'node:assert/strict';
import { getAvailableColors, getColorHex } from './colorHex.js';

test('gets known hex values case-insensitively and uses neutral grey for unknown names', () => {
  assert.equal(getColorHex('RED'), '#C62828');
  assert.equal(getColorHex(' dark GREEN '), '#1B5E3B');
  assert.equal(getColorHex('Unknown shade'), '#9CA3AF');
});

test('builds unique wheel options only from colours present in products and variants', () => {
  assert.deepEqual(getAvailableColors([
    { colors: [' pink ', 'PINK', 'Unknown shade'], variants: [{ color: 'Blue' }, { color: '' }] },
    { colors: ['red'] }
  ]), [
    { name: 'Red', hex: '#C62828' },
    { name: 'Pink', hex: '#E8749A' },
    { name: 'Blue', hex: '#2F5DA8' },
    { name: 'Unknown shade', hex: '#9CA3AF' }
  ]);
});
