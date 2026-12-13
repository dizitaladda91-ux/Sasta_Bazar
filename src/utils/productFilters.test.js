import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesProductFilters } from './productFilters.js';

test('matches a selected product colour', () => {
  assert.equal(matchesProductFilters({ colors: ['Red'] }, { color: 'Red' }), true);
});

test('combines colour and size on the same variant when variants define both', () => {
  const product = {
    colors: ['Red', 'Blue'],
    sizes: ['S', 'M'],
    variants: [{ color: 'Red', size: 'S' }, { color: 'Blue', size: 'M' }]
  };
  assert.equal(matchesProductFilters(product, { color: 'Red', size: 'S' }), true);
  assert.equal(matchesProductFilters(product, { color: 'Red', size: 'M' }), false);
});

test('matches a variant-only colour and size', () => {
  assert.equal(matchesProductFilters({ variants: [{ color: 'Red', size: 'M' }] }, {
    color: 'Red', size: 'M'
  }), true);
});

test('matches colour and size case-insensitively', () => {
  assert.equal(matchesProductFilters({ colors: ['dArK gReEn'], sizes: ['Free Size'] }, {
    color: 'Dark Green', size: 'free size'
  }), true);
});

test('does not match a different product colour', () => {
  assert.equal(matchesProductFilters({ colors: ['Blue'], variants: [{ color: 'Blue' }] }, { color: 'Red' }), false);
});
