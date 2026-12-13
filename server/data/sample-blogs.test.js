import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SAMPLE_BLOG_POSTS } from './sample-blogs.js';

test('kids festive budget post uses GBP and a legacy slug redirect', () => {
  const post = SAMPLE_BLOG_POSTS.find((item) => item.slug === 'kids-festive-outfit-ideas-under-15-gbp');
  assert.ok(post);
  const content = [post.title, post.metaTitle, post.metaDescription, post.excerpt, post.contentHtml,
    ...post.faqs.flatMap(({ question, answer }) => [question, answer])].join(' ');
  assert.match(content, /£15/);
  assert.doesNotMatch(content, /₹|1500/);

  const migration = fs.readFileSync(new URL('../db/migrations/008_kids_blog_gbp_redirect.sql', import.meta.url), 'utf8');
  assert.match(migration, /kids-festive-outfit-ideas-under-1500/);
  assert.match(migration, /ON CONFLICT \(old_slug\) DO UPDATE/);
});
