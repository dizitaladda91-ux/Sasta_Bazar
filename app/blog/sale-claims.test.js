import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('blog presentation and sample posts contain no unverified sale guarantees', async () => {
  const sources = await Promise.all([
    readFile(new URL('./[slug]/page.jsx', import.meta.url), 'utf8'),
    readFile(new URL('../../server/data/sample-blogs.js', import.meta.url), 'utf8')
  ]);
  for (const source of sources) {
    assert.doesNotMatch(source, /50%\s*off|up to 50|best price guarantee/i);
  }
});
