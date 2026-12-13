import test from 'node:test';
import assert from 'node:assert/strict';
import { reportBlogDataError } from './blog-data.js';

test('production blog data errors are logged with context and rethrown', () => {
  const original = console.error;
  const calls = [];
  console.error = (...args) => calls.push(args);
  const error = new Error('database unavailable');
  try {
    assert.throws(() => reportBlogDataError('getPublishedPosts', error, 'production'), error);
    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], '[blog-data:getPublishedPosts]');
    assert.equal(calls[0][1], error);
  } finally {
    console.error = original;
  }
});

test('development blog data errors are logged and permit sample fallback', () => {
  const original = console.error;
  console.error = () => {};
  try {
    assert.equal(reportBlogDataError('getPublishedPosts', new Error('offline'), 'development'), true);
  } finally {
    console.error = original;
  }
});
