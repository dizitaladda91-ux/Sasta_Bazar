import Redis from 'ioredis';
import { upstashHttpError } from './upstashHttpError.js';

class UpstashRestClient {
  constructor(url, token) {
    this.url = url.replace(/\/+$/, '');
    this.token = token;
    this.kind = 'upstash';
  }

  async cmd(parts) {
    const res = await fetch(this.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(parts),
      signal: AbortSignal.timeout(4000)
    });
    if (!res.ok) throw upstashHttpError(res.status);
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    return data.result;
  }

  get(key) { return this.cmd(['GET', key]); }
  set(key, value, ttlSeconds) { return this.cmd(['SET', key, value, 'EX', String(ttlSeconds)]); }
  del(...keys) { return keys.length ? this.cmd(['DEL', ...keys]) : 0; }
  incr(key) { return this.cmd(['INCR', key]); }
  pexpire(key, ms) { return this.cmd(['PEXPIRE', key, String(ms)]); }
  pttl(key) { return this.cmd(['PTTL', key]); }
  async rateLimitIncrement(key, windowMs) {
    return this.cmd(['EVAL', "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('PEXPIRE',KEYS[1],ARGV[1]); end; return n", '1', key, String(windowMs)]);
  }
  async rateLimitDecrement(key) {
    return this.cmd(['EVAL', "if redis.call('EXISTS',KEYS[1])==1 then return redis.call('DECR',KEYS[1]); end; return 0", '1', key]);
  }
  ping() { return this.cmd(['PING']); }

  async scanKeys(pattern, count = 100) {
    const found = [];
    let cursor = '0';
    do {
      const result = await this.cmd(['SCAN', cursor, 'MATCH', pattern, 'COUNT', String(count)]);
      cursor = String(result?.[0] ?? '0');
      if (Array.isArray(result?.[1])) found.push(...result[1]);
    } while (cursor !== '0');
    return found;
  }
}

class IoRedisClient {
  constructor(url) {
    this.kind = 'ioredis';
    this.client = new Redis(url, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,
      tls: url.startsWith('rediss://') ? {} : undefined,
      retryStrategy(times) {
        return Math.min(times * 200, 3000);
      }
    });
    this.client.on('connect', () => console.info('[redis] Connected'));
    this.client.on('error', (err) => console.error('[redis] Error:', err.message));
    this.client.on('reconnecting', () => console.warn('[redis] Reconnecting...'));
  }

  get(key) { return this.client.get(key); }
  set(key, value, ttlSeconds) { return this.client.set(key, value, 'EX', ttlSeconds); }
  del(...keys) { return keys.length ? this.client.del(...keys) : 0; }
  incr(key) { return this.client.incr(key); }
  pexpire(key, ms) { return this.client.pexpire(key, ms); }
  pttl(key) { return this.client.pttl(key); }
  rateLimitIncrement(key, windowMs) {
    return this.client.eval("local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('PEXPIRE',KEYS[1],ARGV[1]); end; return n", 1, key, String(windowMs));
  }
  rateLimitDecrement(key) {
    return this.client.eval("if redis.call('EXISTS',KEYS[1])==1 then return redis.call('DECR',KEYS[1]); end; return 0", 1, key);
  }
  ping() { return this.client.ping(); }

  async scanKeys(pattern, count = 100) {
    const found = [];
    let cursor = '0';
    do {
      const [nextCursor, keys] = await this.client.scan(cursor, 'MATCH', pattern, 'COUNT', count);
      cursor = nextCursor;
      if (keys?.length) found.push(...keys);
    } while (cursor !== '0');
    return found;
  }
}

let cachedClient = null;

export function getRedisClient() {
  if (cachedClient) return cachedClient;
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    cachedClient = new UpstashRestClient(
      process.env.UPSTASH_REDIS_REST_URL,
      process.env.UPSTASH_REDIS_REST_TOKEN
    );
    return cachedClient;
  }
  if (process.env.REDIS_URL) {
    cachedClient = new IoRedisClient(process.env.REDIS_URL);
    return cachedClient;
  }
  return null;
}

export function isRedisEnabled() {
  return Boolean(
    (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) ||
    process.env.REDIS_URL
  );
}
