import test from 'node:test';
import assert from 'node:assert/strict';
import { logger } from './logger.js';

test('logger includes safe error codes but never raw error messages or details', () => {
  const original = console.error;
  const rows = [];
  console.error = (line) => rows.push(line);
  try {
    logger.error('health_check_failed', {
      dependency: 'database',
      error: Object.assign(new Error('postgres://secret-user:secret-password@db'), { code: 'ECONNREFUSED' })
    });
  } finally {
    console.error = original;
  }
  assert.equal(rows.length, 1);
  assert.match(rows[0], /ECONNREFUSED/);
  assert.doesNotMatch(rows[0], /secret-user|secret-password|postgres:\/\//);
});
