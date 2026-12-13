import test from 'node:test';
import assert from 'node:assert/strict';
import { blogSearchRobots, collectionSitemapEntries } from './seo-rules.js';

test('blog search pages request noindex,follow metadata', () => {
  assert.deepEqual(blogSearchRobots({ q: 'lehenga' }), { index: false, follow: true });
  assert.equal(blogSearchRobots({}), undefined);
});

test('collection sitemap entries come from database slugs and deduplicate values', () => {
  const entries = collectionSitemapEntries(['dresses', 'salwar-kameez-suit-sets', 'dresses'], 'https://store.example');
  assert.deepEqual(entries.map((entry) => entry.url), [
    'https://store.example/collection/dresses',
    'https://store.example/collection/salwar-kameez-suit-sets'
  ]);
});
