/**
 * Integration tests for the renewal of the activities' write lock on the test Redis (D-179): work that outlasts the
 * lease keeps the lock, renewal stops when the work ends and at the ceiling, past which `confirm()` refuses, a lease
 * taken over is reported by `confirm()` and never extended, a Redis error refuses at `confirm()` but not during
 * renewal, a timing that would let a lease end unrenewed is refused, and the in-process lock's lease always confirms.
 * The lease is six renewals long, so a slow runner's pauses do not end it.
 *
 * Spec: PROD-003
 */
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  InProcessContentWriteLock,
  RedisContentWriteLock,
  writeLockKey,
} from '../../src/content/ContentWriteLock.js';
import { isAuthError } from '../../src/http/authErrors.js';
import { connectRedis, type Redis } from '../../src/infra/redisClient.js';
import { describeWithServices, serviceEnv } from '../support/services.js';

const TIMING = { leaseMs: 600, waitMs: 1300, pollMs: 10, renewMs: 100, maxHoldMs: 5000 };
type LockRedis = ConstructorParameters<typeof RedisContentWriteLock>[0];

/** The test Redis, with every renewal (a script that extends a lease) counted, or refused when `failing`. */
function watchedRedis(redis: Redis, failing = false) {
  const watched = {
    renewals: 0,
    set: redis.set.bind(redis),
    eval: ((script: string, options: object) => {
      if (!/pexpire/i.test(script)) return redis.eval(script, options);
      watched.renewals += 1;
      return failing ? Promise.reject(new Error('READONLY')) : redis.eval(script, options);
    }) as LockRedis['eval'],
  };
  return watched;
}

describeWithServices('[PROD-003] the renewal of the activities’ write lock', () => {
  let redis: Redis;
  const ids: string[] = [];
  const activity = () => {
    const id = randomUUID();
    ids.push(id);
    return id;
  };

  beforeAll(async () => {
    redis = await connectRedis(serviceEnv().REDIS_URL);
  });
  afterAll(async () => {
    if (ids.length > 0) await redis.del(ids.map(writeLockKey));
    await redis.quit();
  });

  it('[PROD-003] work that outlasts its lease keeps the lock: another holder waits, gets 409 and never runs', async () => {
    // Arrange
    const lock = new RedisContentWriteLock(redis, TIMING);
    const id = activity();
    let ran = false;
    // Act
    const slow = lock.hold(id, () => delay(1600));
    await delay(20);
    const other = await lock
      .hold(id, async () => {
        ran = true;
      })
      .catch((error: unknown) => error);
    const heldAfterTwoLeases = await redis.exists(writeLockKey(id));
    await slow;
    // Assert
    expect(isAuthError(other, 'hvl:content-changed')).toBe(true);
    expect(ran).toBe(false);
    expect(heldAfterTwoLeases).toBe(1);
    expect(await redis.exists(writeLockKey(id))).toBe(0);
  });

  it('[PROD-003] the lease is renewed while the work runs, and no more once it has ended', async () => {
    // Arrange
    const watched = watchedRedis(redis);
    const lock = new RedisContentWriteLock(watched, TIMING);
    const id = activity();
    // Act
    await lock.hold(id, () => delay(650));
    const during = watched.renewals;
    await delay(350);
    // Assert
    expect(during).toBeGreaterThanOrEqual(3);
    expect(watched.renewals).toBe(during);
    expect(await redis.exists(writeLockKey(id))).toBe(0);
  });

  it('[PROD-003] renewal stops at the ceiling, so work that hangs frees the activity within one more lease', async () => {
    // Arrange
    const lock = new RedisContentWriteLock(redis, { ...TIMING, maxHoldMs: 700 });
    const id = activity();
    let refused: unknown;
    let leaseLeft = 0;
    // Act: the work confirms at 900 ms, past the ceiling while the last renewal's lease still lasts
    const hanging = lock.hold(id, async (lease) => {
      await delay(900);
      leaseLeft = await redis.exists(writeLockKey(id));
      refused = await lease.confirm().catch((error: unknown) => error);
      await delay(900);
    });
    await delay(650);
    const beforeCeiling = await redis.exists(writeLockKey(id));
    await delay(950);
    const afterCeiling = await redis.exists(writeLockKey(id));
    await hanging;
    // Assert: 650 ms is past one lease; 1 600 ms is past the ceiling and one more lease
    expect([beforeCeiling, afterCeiling]).toEqual([1, 0]);
    expect(leaseLeft).toBe(1);
    expect(isAuthError(refused, 'hvl:content-changed')).toBe(true);
  });

  it('[PROD-003] confirm() of a lease still held extends it; one taken over is 409 and neither extended nor freed', async () => {
    // Arrange
    const lock = new RedisContentWriteLock(redis, TIMING);
    const held = activity();
    const taken = activity();
    let heldTtl = 0;
    let refused: unknown;
    // Act
    await lock.hold(held, async (lease) => {
      await delay(150);
      await lease.confirm();
      heldTtl = await redis.pTTL(writeLockKey(held));
    });
    await lock.hold(taken, async (lease) => {
      await redis.set(writeLockKey(taken), 'another holder', { PX: 5000 });
      await delay(250);
      refused = await lease.confirm().catch((error: unknown) => error);
    });
    // Assert
    expect(heldTtl).toBeGreaterThan(400);
    expect(isAuthError(refused, 'hvl:content-changed')).toBe(true);
    expect(await redis.get(writeLockKey(taken))).toBe('another holder');
    expect(await redis.pTTL(writeLockKey(taken))).toBeGreaterThan(4000);
  });

  it('[PROD-003] a Redis error refuses at confirm(); during renewal it is ignored and the work runs on', async () => {
    // Arrange
    const watched = watchedRedis(redis, true);
    const lock = new RedisContentWriteLock(watched, TIMING);
    const id = activity();
    let renewed = 0;
    // Act: renewals are counted before the confirmation, so only renewals tried again after an error count
    const confirmed = await lock.hold(id, async (lease) => {
      await delay(450);
      renewed = watched.renewals;
      return lease.confirm().catch((error: unknown) => error);
    });
    // Assert
    expect(renewed).toBeGreaterThanOrEqual(2);
    expect((confirmed as Error).message).toBe('READONLY');
    expect(await redis.exists(writeLockKey(id))).toBe(0);
  });

  it('[PROD-003] a timing that would let a lease end before it is renewed is refused when the lock is built', () => {
    // Arrange
    const build = (timing: { leaseMs: number; renewMs?: number; maxHoldMs?: number }) => () =>
      new RedisContentWriteLock(redis, { waitMs: 10, pollMs: 10, ...timing });
    // Act
    const refused = [
      build({ leaseMs: 300, renewMs: 300 }),
      build({ leaseMs: 2 }),
      build({ leaseMs: 300, maxHoldMs: 0 }),
    ];
    // Assert
    for (const builder of refused) expect(builder).toThrow(RangeError);
    expect(build({ leaseMs: 300 })).not.toThrow();
  });

  it('[PROD-003] the in-process lock hands its work a lease whose confirm() passes', async () => {
    // Arrange
    const lock = new InProcessContentWriteLock();
    // Act
    const done = await lock.hold(activity(), async (lease) => {
      await lease.confirm();
      return 'saved';
    });
    // Assert
    expect(done).toBe('saved');
  });
});
