import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldImportLegacyData } from './legacy-import.js';

test('legacy JSON imports are disabled in production unless explicitly allowed', () => {
  assert.equal(shouldImportLegacyData({ NODE_ENV: 'production' }), false);
  assert.equal(shouldImportLegacyData({ NODE_ENV: 'production', ALLOW_LEGACY_IMPORT: 'false' }), false);
  assert.equal(shouldImportLegacyData({ NODE_ENV: 'production', ALLOW_LEGACY_IMPORT: 'true' }), true);
  assert.equal(shouldImportLegacyData({ NODE_ENV: 'development' }), true);
});
