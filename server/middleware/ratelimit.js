import { rateLimit } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { getRedisClient } from '../lib/redis.js';

function normalizeIp(ip) {
  const raw = String(ip || 'unknown').trim().replace(/^::ffff:/i, '');
  if (raw.includes(':')) {
    return raw.split(':').slice(0, 4).join(':');
  }
  return raw;
}

export function createRedisRateLimitStore(prefix, windowMs) {
  return {
    async increment(key) {
      const redis = getRedisClient();
      if (!redis) {
        return { totalHits: 1, resetTime: new Date(Date.now() + windowMs) };
      }
      const fullKey = `sb:v1:rl:${prefix}:${key}`;
      const totalHits = Number(await redis.rateLimitIncrement(fullKey, windowMs));
      const ttlMs = Number(await redis.pttl(fullKey));
      const resetTime = new Date(Date.now() + (ttlMs > 0 ? ttlMs : windowMs));
      return { totalHits, resetTime };
    },
    async decrement(key) {
      const redis = getRedisClient();
      if (!redis) return;
      await redis.rateLimitDecrement(`sb:v1:rl:${prefix}:${key}`).catch(() => {});
    },
    async resetKey(key) {
      const redis = getRedisClient();
      if (!redis) return;
      await redis.del(`sb:v1:rl:${prefix}:${key}`).catch(() => {});
    }
  };
}

const makeLimiter = ({ name = 'api', windowMs, limit, message, keyGenerator }) => rateLimit({
  windowMs,
  limit,
  standardHeaders: true,
  legacyHeaders: false,
  ...(getRedisClient() ? { store: createRedisRateLimitStore(name, windowMs) } : {}),
  ...(keyGenerator ? { keyGenerator } : {}),
  handler: (_req, res) => res.status(429).json({ success: false, message })
});

const minute = 60 * 1000;
const hour = 60 * minute;

const ipAndEmailKey = (req) => (
  `${normalizeIp(req.ip)}|${String(req.body?.email || '').trim().toLowerCase()}`
);

export const AUTH_RATE_LIMITS = Object.freeze({ windowMs: 15 * minute, perIp: 20, perIdentity: 10 });

export function getAuthIdentityRateLimitKey(req) {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (email) return `email:${email}`;
  const uid = String(req.body?.uid || req.body?.userId || '').trim().toLowerCase();
  if (uid) return `identity:${uid}`;
  const challengeToken = String(req.body?.challengeToken || '');
  const payload = challengeToken ? jwt.decode(challengeToken) : null;
  return payload?.sub ? `identity:${String(payload.sub).toLowerCase()}` : 'identity:unknown';
}

export const generalLimiter = makeLimiter({
  windowMs: 15 * minute,
  limit: 300,
  message: 'Too many requests from this address. Please try again later.'
});

export const loginLimiter = makeLimiter({
  windowMs: 15 * minute,
  limit: 5,
  keyGenerator: ipAndEmailKey,
  message: 'Too many login attempts. Please try again later.'
});

export const loginPerIpLimiter = makeLimiter({
  name: 'auth-ip',
  windowMs: AUTH_RATE_LIMITS.windowMs,
  limit: AUTH_RATE_LIMITS.perIp,
  keyGenerator: (req) => normalizeIp(req.ip),
  message: 'Too many sign-in or recovery attempts from this address. Try again in 15 minutes.'
});

export const loginPerIdentityLimiter = makeLimiter({
  // v2 also clears the old shared identity:unknown bucket created by OTP
  // verification requests, which do not include an email address.
  name: 'auth-identity-v2',
  windowMs: AUTH_RATE_LIMITS.windowMs,
  limit: AUTH_RATE_LIMITS.perIdentity,
  keyGenerator: getAuthIdentityRateLimitKey,
  message: 'Too many sign-in or recovery attempts for this account. Try again in 15 minutes.'
});

export const registerLimiter = makeLimiter({
  // Keep registration attempts separate from the general API Redis bucket.
  name: 'register-v2',
  windowMs: hour,
  limit: 10,
  keyGenerator: ipAndEmailKey,
  message: 'Too many registration attempts. Please try again later.'
});

export const contactLimiter = makeLimiter({
  windowMs: hour,
  limit: 5,
  message: 'Too many form submissions. Please try again later.'
});

export const customizationLimiter = makeLimiter({
  windowMs: hour,
  limit: 5,
  message: 'Too many form submissions. Please try again later.'
});

export const newsletterLimiter = makeLimiter({
  windowMs: hour,
  limit: 5,
  message: 'Too many form submissions. Please try again later.'
});

export const trackLimiter = makeLimiter({
  windowMs: 15 * minute,
  limit: 300,
  message: 'Too many analytics events. Please try again later.'
});

export const checkoutLimiter = makeLimiter({
  windowMs: 15 * minute,
  limit: 60,
  message: 'Too many checkout requests. Please try again later.'
});
