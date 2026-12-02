import test from 'node:test';
import assert from 'node:assert/strict';
import { cacheAside, invalidateRedisPrefix } from './redisCache.js';

function createFakeRedis() {
  const map = new Map();
  return {
    async get(k) { return map.get(k) ?? null; },
    async set(k, v) { map.set(k, v); },
    async del(...keys) { keys.forEach((k) => map.delete(k)); return keys.length; },
    async scanKeys(pattern) {
      const prefix = pattern.replace(/\*$/, '');
      return [...map.keys()].filter((k) => k.startsWith(prefix));
    }
  };
}

test('cacheAside caches loader results and returns hit on second read', async () => {
  const fake = createFakeRedis();
  let calls = 0;
  const loader = async () => {
    calls += 1;
    return { title: 'Lehenga Choli' };
  };

  const first = await cacheAside('product:lehenga', 300, loader, fake);
  assert.equal(first.hit, false);
  assert.equal(first.value.title, 'Lehenga Choli');

  const second = await cacheAside('product:lehenga', 300, loader, fake);
  assert.equal(second.hit, true);
  assert.equal(second.value.title, 'Lehenga Choli');
  assert.equal(calls, 1);
});

test('invalidateRedisPrefix removes matching keys via scanKeys', async () => {
  const fake = createFakeRedis();
  await cacheAside('products:all', 300, async () => [1, 2], fake);
  await cacheAside('products:kids', 300, async () => [3], fake);
  await cacheAside('categories:all', 300, async () => ['a'], fake);

  const deleted = await invalidateRedisPrefix('products:', fake);
  assert.equal(deleted, 2);

  const afterProducts = await cacheAside('products:all', 300, async () => [9], fake);
  assert.equal(afterProducts.hit, false);
  const afterCat = await cacheAside('categories:all', 300, async () => ['b'], fake);
  assert.equal(afterCat.hit, true);
});
