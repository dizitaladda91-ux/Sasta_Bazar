import crypto from 'node:crypto';

export function matchesTrackingToken(storedToken, suppliedToken) {
  if (typeof storedToken !== 'string' || typeof suppliedToken !== 'string') return false;
  const stored = Buffer.from(storedToken);
  const supplied = Buffer.from(suppliedToken);
  return stored.length === supplied.length && stored.length >= 40 && crypto.timingSafeEqual(stored, supplied);
}
