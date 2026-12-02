import { getRedisClient } from '../lib/redis.js';

export const REDIS_KEY_PREFIX = 'sb:v1:';

export async function cacheAside(key, ttlSeconds, loader, client = getRedisClient()) {
  const fullKey = key.startsWith(REDIS_KEY_PREFIX) ? key : `${REDIS_KEY_PREFIX}${key}`;
  if (!client) {
    return { value: await loader(), hit: false };
  }

  try {
    const raw = await client.get(fullKey);
    if (raw) {
      return { value: JSON.parse(raw), hit: true };
    }
  } catch (err) {
    console.warn('[redis:cache-read-failed]', err.message);
  }

  const fresh = await loader();
  if (fresh !== undefined && fresh !== null) {
    try {
      await client.set(fullKey, JSON.stringify(fresh), ttlSeconds);
    } catch (err) {
      console.warn('[redis:cache-write-failed]', err.message);
    }
  }
  return { value: fresh, hit: false };
}

export async function invalidateRedisPrefix(prefix, client = getRedisClient()) {
  if (!client) return 0;
  const fullPrefix = prefix.startsWith(REDIS_KEY_PREFIX) ? prefix : `${REDIS_KEY_PREFIX}${prefix}`;
  try {
    const keys = await client.scanKeys(`${fullPrefix}*`, 100);
    if (!keys.length) return 0;
    await client.del(...keys);
    return keys.length;
  } catch (err) {
    console.warn('[redis:invalidate-failed]', err.message);
    return 0;
  }
}
