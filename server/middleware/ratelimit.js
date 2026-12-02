import { rateLimit } from 'express-rate-limit';
import { getRedisClient } from '../lib/redis.js';

function normalizeIp(ip) {
  const raw = String(ip || 'unknown').trim().replace(/^::ffff:/i, '');
  if (raw.includes(':')) {
    return raw.split(':').slice(0, 4).join(':');
  }
  return raw;
}

function createRedisRateLimitStore(prefix, windowMs) {
  return {
    async increment(key) {
      const redis = getRedisClient();
      if (!redis) {
        return { totalHits: 1, resetTime: new Date(Date.now() + windowMs) };
      }
      const fullKey = `sb:v1:rl:${prefix}:${key}`;
      const totalHits = Number(await redis.incr(fullKey));
      if (totalHits === 1) {
        await redis.pexpire(fullKey, windowMs);
      }
      const ttlMs = Number(await redis.pttl(fullKey));
      const resetTime = new Date(Date.now() + (ttlMs > 0 ? ttlMs : windowMs));
      return { totalHits, resetTime };
    },
    async decrement(key) {
      const redis = getRedisClient();
      if (!redis) return;
      await redis.del(`sb:v1:rl:${prefix}:${key}`).catch(() => {});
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

export const registerLimiter = makeLimiter({
  windowMs: hour,
  limit: 5,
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
  limit: 20,
  message: 'Too many tracking requests. Please try again later.'
});

export const checkoutLimiter = makeLimiter({
  windowMs: 15 * minute,
  limit: 20,
  message: 'Too many checkout requests. Please try again later.'
});
