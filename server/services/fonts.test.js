import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Playfair Display is loaded through next/font for both routers', async () => {
  const [appLayout, pagesApp, tailwind, css] = await Promise.all([
    readFile(new URL('../../app/layout.jsx', import.meta.url), 'utf8'),
    readFile(new URL('../../pages/_app.jsx', import.meta.url), 'utf8'),
    readFile(new URL('../../tailwind.config.js', import.meta.url), 'utf8'),
    readFile(new URL('../../src/index.css', import.meta.url), 'utf8')
  ]);
  assert.match(appLayout, /Playfair_Display/);
  assert.match(pagesApp, /Playfair_Display/);
  assert.match(tailwind, /var\(--font-playfair-display\)/);
  assert.doesNotMatch(css, /@import\s+url\([^)]*fonts\.googleapis\.com/i);
});
