import test from 'node:test';
import assert from 'node:assert/strict';
import { isAllowedImageHost } from './image-host.js';

test('image host helper mirrors Next remotePatterns and accepts local paths', () => {
  for (const source of [
    '/images/local.jpg',
    'https://res.cloudinary.com/demo/image.jpg',
    'https://cdn.shopify.com/s/files/image.jpg',
    'https://project.supabase.co/storage/image.jpg',
    'https://files.stripe.com/image.jpg'
  ]) assert.equal(isAllowedImageHost(source), true, source);
  for (const source of ['https://images.example/image.jpg', 'http://cdn.shopify.com/image.jpg', '//evil.example/image.jpg']) {
    assert.equal(isAllowedImageHost(source), false, source);
  }
});
