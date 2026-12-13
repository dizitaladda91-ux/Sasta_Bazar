import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Pages API route config carries maxDuration alongside bodyParser', async () => {
  const source = await readFile(new URL('../../pages/api/[[...path]].js', import.meta.url), 'utf8');
  assert.match(source, /export const config\s*=\s*\{\s*api:\s*\{\s*bodyParser:\s*false\s*\},\s*maxDuration:\s*60\s*\}/);
  assert.doesNotMatch(source, /export const maxDuration/);
});
