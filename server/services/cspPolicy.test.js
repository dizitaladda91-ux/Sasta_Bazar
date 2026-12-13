import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('CSP unsafe-inline use has a documented nonce migration plan', () => {
  const config = fs.readFileSync(new URL('../../next.config.mjs', import.meta.url), 'utf8');
  const plan = fs.readFileSync(new URL('../../docs/csp-nonce-plan.md', import.meta.url), 'utf8');
  assert.match(config, /Next\.js currently emits inline bootstrap scripts/);
  assert.match(plan, /report-only policy first/);
  assert.match(plan, /Stripe Elements/);
});
