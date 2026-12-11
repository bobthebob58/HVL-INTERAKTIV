/**
 * Integration tests for ltijs's cache on our node-redis client: prefixed keys, the TTL ltijs passes, misses, and
 * a platform's key set that stays for a minute after it was fetched, whatever asks for its removal (D-141).
 *
 * Spec: LTI-001, LTI-002
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { connectRedis, type Redis } from '../../../src/infra/redisClient.js';
import {
  JWKS_KEEP_MS,
  JWKS_KEY_PREFIX,
  LTI_CACHE_PREFIX,
  LtiCacheManager,
} from '../../../src/lti/storage/LtiCacheManager.js';
import { describeWithServices, serviceEnv, uniqueName } from '../../support/services.js';

/** A value's TTL in the expiry test: long enough that only the test's own shortening ends it. */
const VALUE_TTL_MS = 60_000;
/** What ltijs caches: a platform's public JWKS (`oidc:jwks:<url>`) or the tool's keyset (`keyset:default`). */
const JWKS = [{ kty: 'RSA', kid: 'canvas-2026', n: 'AQAB-modulus', e: 'AQAB', alg: 'RS256', use: 'sig' }];

describeWithServices('[LTI-001] LtiCacheManager on Redis', () => {
  let redis: Redis;
  let cache: LtiCacheManager;
  const keys: string[] = [];
  const uniqueKey = () => keys[keys.push(`oidc:jwks:https://${uniqueName('jwks')}.example.test/jwks`) - 1]!;

  beforeAll(async () => {
    redis = await connectRedis(serviceEnv().REDIS_URL);
    cache = new LtiCacheManager(redis);
  });

  /** The tool's own key set, which ltijs removes whenever its keys change (`keyset:default` in ltijs). */
  const toolKey = () => keys[keys.push(`keyset:${uniqueName('tool')}`) - 1]!;
  const freshMark = (key: string) => `${LTI_CACHE_PREFIX}fresh:${key}`;

  afterAll(async () => {
    if (keys.length > 0) await redis.del(keys.flatMap((key) => [LTI_CACHE_PREFIX + key, freshMark(key)]));
    await redis.quit();
  });

  it('[LTI-001] stores the value as JSON under the hvli:lti:cache: prefix with the TTL ltijs passes', async () => {
    // Arrange
    const key = uniqueKey();
    // Act
    await cache.set(key, JWKS, 5 * 60 * 1000);
    // Assert
    expect(await cache.get(key)).toEqual(JWKS);
    expect(JSON.parse((await redis.get(LTI_CACHE_PREFIX + key)) ?? 'null')).toEqual(JWKS);
    expect(await redis.exists(key)).toBe(0);
    const ttl = await redis.pTTL(LTI_CACHE_PREFIX + key);
    expect(ttl).toBeGreaterThan(5 * 60 * 1000 - 5000);
    expect(ttl).toBeLessThanOrEqual(5 * 60 * 1000);
  });

  it('[LTI-001] a value is gone once its TTL has passed', async () => {
    // Arrange
    const key = uniqueKey();
    await cache.set(key, JWKS, VALUE_TTL_MS);
    // Act
    const before = await cache.get(key);
    const ttl = await redis.pTTL(LTI_CACHE_PREFIX + key);
    // WHY: the TTL is Redis's own; the test shortens it to one millisecond instead of waiting for it (D-213).
    await redis.pExpire(LTI_CACHE_PREFIX + key, 1);
    // Assert
    expect(before).toEqual(JWKS);
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(VALUE_TTL_MS);
    await expect.poll(() => cache.get(key), { timeout: 5000 }).toBeUndefined();
    await redis.del(freshMark(key));
  });

  it('[LTI-001] never stores a value without a positive, finite TTL, nor an undefined value', async () => {
    // Arrange
    const key = uniqueKey();
    // Act
    for (const ttl of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) await cache.set(key, JWKS, ttl);
    await cache.set(key, undefined, 1000);
    // Assert
    expect(await redis.exists(LTI_CACHE_PREFIX + key)).toBe(0);
  });

  it('[LTI-001] a platform’s key set fetched just now stays when ltijs asks to remove it; later it goes', async () => {
    // Arrange: a key set as ltijs caches it after a fetch
    const key = uniqueKey();
    await cache.set(key, JWKS, 5 * 60 * 1000);
    // Act: ltijs removes the set when a token names a key ID it does not hold, to fetch again
    await cache.delete(key);
    await cache.delete(key);
    const kept = await cache.get(key);
    // WHY: the mark's time passing is its key expiring; the test removes the key instead of waiting a minute.
    const markTtl = await redis.pTTL(freshMark(key));
    await redis.del(freshMark(key));
    await cache.delete(key);
    // Assert
    expect(kept).toEqual(JWKS);
    expect(key.startsWith(JWKS_KEY_PREFIX)).toBe(true);
    expect(markTtl).toBeGreaterThan(JWKS_KEEP_MS - 5000);
    expect(markTtl).toBeLessThanOrEqual(JWKS_KEEP_MS);
    expect(await cache.get(key)).toBeUndefined();
  });

  it('[LTI-001] the mark never outlives its key set', async () => {
    // Arrange + Act: a key set cached for less than the keep time
    const key = uniqueKey();
    await cache.set(key, JWKS, 2000);
    // Assert
    expect(await redis.pTTL(freshMark(key))).toBeLessThanOrEqual(2000);
  });

  it('[LTI-001] delete removes a value; a missing or non-JSON value is a miss', async () => {
    // Arrange: the tool's own key set, which has no keep time
    const [stored, foreign] = [toolKey(), uniqueKey()];
    await cache.set(stored, { keys: JWKS }, 60_000);
    await redis.set(LTI_CACHE_PREFIX + foreign, 'not json {', { PX: 60_000 });
    // Act
    await cache.delete(stored);
    // Assert
    expect(await cache.get(stored)).toBeUndefined();
    expect(await cache.get(foreign)).toBeUndefined();
    expect(await cache.get(uniqueKey())).toBeUndefined();
  });

  it('[LTI-001] listen and close leave the shared Redis client connected', async () => {
    // Act
    await cache.listen();
    await cache.close();
    // Assert
    expect(redis.isOpen).toBe(true);
    expect(await redis.ping()).toBe('PONG');
  });
});
