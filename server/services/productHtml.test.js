import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeProductHtml } from './productHtml.js';

test('sanitizes product descriptions before they can be rendered as HTML', () => {
  const clean = sanitizeProductHtml('<p>Soft cotton</p><script>alert(1)</script><img src="https://images.example/x.jpg" alt="Soft cotton" onerror="alert(2)"><a href="//evil.example/x">bad link</a><img src="//evil.example/x.jpg">');
  assert.ok(clean.includes('<p>Soft cotton</p>'));
  assert.ok(clean.includes('<img src="https://images.example/x.jpg" alt="Soft cotton" />'));
  assert.ok(!clean.includes('<script'));
  assert.ok(!clean.includes('onerror'));
  assert.ok(!clean.includes('//evil.example'));
});

test('target blank links always receive safe rel attributes', () => {
  const clean = sanitizeProductHtml('<a href="https://example.com" target="_blank">source</a><a href="https://example.com">same tab</a>');
  assert.match(clean, /target="_blank" rel="noopener noreferrer"/);
  assert.doesNotMatch(clean.match(/<a href="https:\/\/example\.com">same tab<\/a>/)?.[0] || '', /rel=/);
});
