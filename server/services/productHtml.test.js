import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeProductHtml } from './productHtml.js';

test('sanitizes product descriptions before they can be rendered as HTML', () => {
  const clean = sanitizeProductHtml('<p>Soft cotton</p><script>alert(1)</script><img src="//evil.example/x" onerror="alert(2)">');
  assert.ok(clean.includes('<p>Soft cotton</p>'));
  assert.ok(!clean.includes('<script'));
  assert.ok(!clean.includes('onerror'));
  assert.ok(!clean.includes('//evil.example'));
});
