import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOtpAuthUri,
  consumeBackupCode,
  decryptTotpSecret,
  encryptTotpSecret,
  generateBackupCodes,
  generateTotpCode,
  generateTotpSecret,
  getVerifiedTotpCounter,
  verifyTotpCode
} from './twoFactor.js';

test('generates valid Base32 secret and verifies TOTP within window', () => {
  const secret = generateTotpSecret();
  assert.match(secret, /^[A-Z2-7]{32}$/);
  const now = 1_700_000_000_000;
  const code = generateTotpCode(secret, now);
  assert.match(code, /^\d{6}$/);
  assert.equal(verifyTotpCode(secret, code, 1, now), true);
  assert.equal(getVerifiedTotpCounter(secret, code, 1, now), Math.floor(now / 30_000));
  assert.equal(verifyTotpCode(secret, code, 1, now + 30_000), true);
  assert.equal(verifyTotpCode(secret, '000000', 0, now), code === '000000');
});

test('builds standard otpauth URI for Authenticator apps', () => {
  const uri = buildOtpAuthUri({ email: 'user@example.com', secret: 'JBSWY3DPEHPK3PXP' });
  assert.ok(uri.startsWith('otpauth://totp/'));
  assert.ok(uri.includes('secret=JBSWY3DPEHPK3PXP'));
  assert.ok(uri.includes('issuer=SASTA%20BAZAAR'));
});

test('generates and consumes single-use backup codes', async () => {
  const { plainCodes, hashes } = await generateBackupCodes(4);
  assert.equal(plainCodes.length, 4);
  assert.equal(hashes.length, 4);

  const first = await consumeBackupCode(plainCodes[0], hashes);
  assert.equal(first.matched, true);
  assert.equal(first.remainingHashes.length, 3);

  const replay = await consumeBackupCode(plainCodes[0], first.remainingHashes);
  assert.equal(replay.matched, false);
});

test('encrypts and decrypts TOTP secrets with legacy plaintext compatibility', () => {
  process.env.TWO_FACTOR_ENCRYPTION_KEY = 'test-encryption-key-at-least-32-characters-long';
  const secret = 'JBSWY3DPEHPK3PXP';
  const encrypted = encryptTotpSecret(secret);
  assert.ok(encrypted.startsWith('enc:v1:'));
  assert.notEqual(encrypted, secret);
  assert.equal(decryptTotpSecret(encrypted), secret);
  assert.equal(decryptTotpSecret(secret), secret);
});

test('does not use JWT_SECRET as a 2FA encryption key fallback', () => {
  const originalKey = process.env.TWO_FACTOR_ENCRYPTION_KEY;
  const originalJwt = process.env.JWT_SECRET;
  delete process.env.TWO_FACTOR_ENCRYPTION_KEY;
  process.env.JWT_SECRET = 'jwt-secret-with-more-than-32-characters';
  try {
    assert.throws(() => encryptTotpSecret('JBSWY3DPEHPK3PXP'), /TWO_FACTOR_ENCRYPTION_KEY/);
  } finally {
    if (originalKey === undefined) delete process.env.TWO_FACTOR_ENCRYPTION_KEY;
    else process.env.TWO_FACTOR_ENCRYPTION_KEY = originalKey;
    if (originalJwt === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalJwt;
  }
});
