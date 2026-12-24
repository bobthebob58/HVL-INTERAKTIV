/**
 * Integration tests for the library-install lock as a renewed lease on the real test Redis, with a short lease:
 * work that outlasts several leases keeps its lock, a lock a stopped node left runs out and lets the next caller
 * in, and a call that lost its lock neither deletes nor extends the lock of the holder that took it.
 *
 * Spec: H5P-004
 */
import { setTimeout as delay } from 'node:timers/promises';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { H5P_LOCK_PREFIX, RedisLeaseLock } from '../../../src/h5p/storage/RedisLeaseLock.js';
import { connectRedis, type Redis } from '../../../src/infra/redisClient.js';
import { EXTEND_SCRIPT } from '../../../src/infra/LeaseRenewal.js';
import { until } from '../../infra/support/redisRelay.js';
import { capturedLogger } from '../../support/capturedLogger.js';
import { pausePoint } from '../../support/pausePoints.js';
import { describeWithServices, serviceEnv, uniqueName } from '../../support/services.js';
import { recordingRedis, type RecordingRedis } from '../support/recordingRedis.js';

// WHY: a lease of four seconds renewed every 0.4 s, so that a machine that stalls for a second or two does not
// end the lease by itself.
const SHORT = { leaseMs: 4_000, renewMs: 400, pollMs: 25, releaseWaitMs: 1_000 };
const LONG = { timeout: 45_000, maxOccupationTime: 60_000 };

describeWithServices('[H5P-004] the library-install lock is a renewed lease', () => {
  let redisA: Redis;
  let redisB: Redis;
  let sentByA: RecordingRedis;
  let nodeA: RedisLeaseLock;
  let nodeB: RedisLeaseLock;
  const log = capturedLogger('warn');
  const renewals = (name: string, answer: number): number =>
    sentByA.commands.filter(
      (one) => one.args[0] === EXTEND_SCRIPT && one.key.endsWith(name) && one.answer === answer,
    ).length;

  beforeAll(async () => {
    const url = serviceEnv().REDIS_URL;
    [redisA, redisB] = await Promise.all([connectRedis(url), connectRedis(url)]);
    sentByA = recordingRedis(redisA);
    nodeA = new RedisLeaseLock(sentByA.client, log.logger, SHORT);
    nodeB = new RedisLeaseLock(redisB, undefined, SHORT);
  });

  afterAll(async () => {
    await Promise.all([redisA.quit(), redisB.quit()]);
  });

  it('[H5P-004] work that outlasts several leases keeps its lock, and the next caller starts when it ends', async () => {
    // Arrange: the first work stops at a gate while a second node asks for the same lock
    const name = uniqueName('install-library:H5P.Long-1.0');
    const order: string[] = [];
    const gate = pausePoint();
    const first = nodeA.acquire(
      name,
      async () => (order.push('first:start'), await gate.wait(), order.push('first:end')),
      LONG,
    );
    await gate.hasReached;
    const second = nodeB.acquire(name, () => Promise.resolve(order.push('second:start')), LONG);
    // Act: more than two leases pass (21 renewals 0.4 s apart against a lease of 4 s)
    await until(() => renewals(name, 1) >= 21, 30_000);
    const holder = await redisB.get(H5P_LOCK_PREFIX + name);
    const startedMeanwhile = [...order];
    gate.release();
    await Promise.all([first, second]);
    // Assert: the key still held the first call's token, and the second work started only after the first ended
    expect(holder).toBe(sentByA.takes(name)[0]?.args[1]);
    expect(startedMeanwhile).toEqual(['first:start']);
    expect(order).toEqual(['first:start', 'first:end', 'second:start']);
  }, 60_000);

  it('[H5P-004] a lock a stopped node left runs out by itself and lets the next caller in, not before', async () => {
    // Arrange: a key nobody renews, as a node that stopped leaves it
    const name = uniqueName('install-library:H5P.Stopped-1.0');
    const before = performance.now();
    await redisA.set(H5P_LOCK_PREFIX + name, 'a stopped node', { PX: 600 });
    // Act
    const value = await nodeB.acquire(name, () => Promise.resolve('in'), LONG);
    // Assert: measured from before the key was set, so a slow machine can only make the wait longer
    expect(value).toBe('in');
    expect(performance.now() - before).toBeGreaterThanOrEqual(590);
  });

  it('[H5P-004] a call that lost its lock neither deletes nor extends the lock of the holder that took it', async () => {
    // Arrange: the work holds the lock at a gate; then another holder's value is in the key
    const name = uniqueName('install-library:H5P.Lost-1.0');
    const key = H5P_LOCK_PREFIX + name;
    const gate = pausePoint();
    const call = nodeA.acquire(name, async () => (await gate.wait(), 'installed'), LONG);
    await gate.hasReached;
    await redisB.set(key, 'another holder', { PX: 30_000 });
    // Act: a renewal finds the key is not this call's; then the work ends
    await until(() => renewals(name, 0) > 0, 10_000);
    const leftAfterTheRenewal = await redisB.pTTL(key);
    await delay(3 * SHORT.renewMs);
    const renewalsLater = renewals(name, 0);
    gate.release();
    const value = await call;
    // Assert: the value; the other holder's key untouched, with its own 30 seconds and not this call's 4-second
    // lease; no renewal after the one that found the key was another's; and one warning line
    expect(value).toBe('installed');
    expect(await redisB.get(key)).toBe('another holder');
    expect(leftAfterTheRenewal).toBeGreaterThan(10_000);
    expect(renewalsLater).toBe(1);
    const lines = log.lines.filter((line) => line.includes(name));
    expect(lines.map((line) => (JSON.parse(line) as { msg: string }).msg)).toEqual([
      'library lock: the lock was lost while its work ran',
    ]);
    expect(lines.join('')).not.toContain(String(sentByA.takes(name)[0]?.args[1]));
    await redisB.del(key);
  });
});
