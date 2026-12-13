import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { createSessionStore } from '../services/sessionStore.js';
import { verifyAdminFromToken } from './auth.js';

const secret = 'test-secret-that-is-long-enough-for-hmac';

test('admin token verifier requires an active session and HS256 signature', async () => {
  const sessions = createSessionStore();
  await sessions.createSession({ jti: 'active-jti', userId: 8, role: 'admin', email: 'admin@example.com' });
  const token = jwt.sign({ sub: '8', role: 'admin', jti: 'active-jti' }, secret, { algorithm: 'HS256' });
  const queryFn = async () => ({ rows: [{ role: 'admin', tokens_valid_after: null }] });
  const payload = await verifyAdminFromToken(token, { secret, sessions, queryFn });
  assert.equal(payload.sub, '8');
  await assert.rejects(
    verifyAdminFromToken(jwt.sign({ sub: '8', role: 'admin', jti: 'missing' }, secret), { secret, sessions, queryFn }),
    (error) => error.status === 401
  );
  await assert.rejects(
    verifyAdminFromToken(jwt.sign({ sub: '8', role: 'admin', jti: 'active-jti' }, secret, { algorithm: 'HS512' }), { secret, sessions, queryFn }),
    (error) => error.status === 401
  );
});
