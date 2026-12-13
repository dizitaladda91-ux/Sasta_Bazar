import test from 'node:test';
import assert from 'node:assert/strict';
import { readableTextOn } from './readableTextOn.js';

test('uses dark text for light wheel colours', () => {
  for (const hex of ['#FFFFFF', '#F4F2EC', '#D4A82A', '#CDB79E']) {
    assert.equal(readableTextOn(hex), '#1F1F1F', hex);
  }
});

test('uses white text for dark wheel colours', () => {
  for (const hex of ['#000000', '#1A2030', '#7B1E1E', '#5E1F55', '#2F5DA8']) {
    assert.equal(readableTextOn(hex), '#FFFFFF', hex);
  }
});

test('accepts shorthand hex and safely falls back for invalid input', () => {
  assert.equal(readableTextOn('#fff'), '#1F1F1F');
  assert.equal(readableTextOn('not-a-colour'), '#1F1F1F');
  assert.equal(readableTextOn(undefined), '#1F1F1F');
});
