/**
 * Integration tests for waiting for the lock Lumi takes around a library install, on the real test Redis and
 * through the provider `createH5pStorage` hands the engine: a wait that runs out refuses the caller and never runs
 * its work, two calls on one client exclude each other, two names do not, and the work's own value and error come
 * back unchanged.
 *
 * Spec: H5P-004
 */
import { setTimeout as delay } from 'node:timers/promises';
import type { ILockProvider } from '@lumieducation/h5p-server';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { connectRedis, type Redis } from '../../../src/infra/redisClient.js';
import { until } from '../../infra/support/redisRelay.js';
import { pausePoint } from '../../support/pausePoints.js';
import { describeWithServices, serviceEnv, uniqueName } from '../../support/services.js';
import { lockProviderOn, recordingRedis, type RecordingRedis } from '../support/recordingRedis.js';

const LONG = { timeout: 20_000, maxOccupationTime: 20_000 };
// A wait shorter than the lock's ten-second lease: a caller that gets the lock within it got a lock that was given
// back, not one that ran out.
const GIVEN_BACK = { timeout: 5_000, maxOccupationTime: 20_000 };

describeWithServices('[H5P-004] waiting for the library-install lock', () => {
  let redisA: Redis;
  let redisB: Redis;
  let nodeA: ILockProvider;
  let nodeB: ILockProvider;
  let sentByB: RecordingRedis;

  beforeAll(async () => {
    const url = serviceEnv().REDIS_URL;
    [redisA, redisB] = await Promise.all([connectRedis(url), connectRedis(url)]);
    sentByB = recordingRedis(redisB);
    nodeA = lockProviderOn(redisA);
    nodeB = lockProviderOn(sentByB.client);
  });

  afterAll(async () => {
    await Promise.all([redisA.quit(), redisB.quit()]);
  });

  it("[H5P-004] a caller whose wait runs out is refused with Lumi's word, and its work never runs", async () => {
    // Arrange: one node holds the lock until the test lets it go
    const name = uniqueName('install-library:H5P.Wait-1.0');
    const gate = pausePoint();
    const held = nodeA.acquire(name, gate.wait, LONG);
    await gate.hasReached;
    const work = vi.fn(() => Promise.resolve('ran'));
    // Act: the other node waits 300 ms for it
    const outcome = await nodeB.acquire(name, work, { timeout: 300, maxOccupationTime: 5_000 }).then(
      () => 'answered',
      (error: Error) => error.message,
    );
    const asked = sentByB.takes(name).length;
    await delay(300);
    // Assert: refused with the word Lumi compares with, and it has stopped asking Redis
    expect(outcome).toBe('timeout');
    expect(asked).toBeGreaterThan(0);
    expect(sentByB.takes(name)).toHaveLength(asked);
    // Assert: the lock is free again once its holder ends, and the refused work never ran, also later
    gate.release();
    await held;
    await expect(nodeB.acquire(name, () => Promise.resolve('next'), GIVEN_BACK)).resolves.toBe('next');
    expect(work).not.toHaveBeenCalled();
  });

  it('[H5P-004] two calls for one name on one client run one after the other', async () => {
    // Arrange: the first call's work stops at a gate
    const name = uniqueName('install-library:H5P.Twice-1.0');
    const order: string[] = [];
    const gate = pausePoint();
    const first = nodeB.acquire(
      name,
      async () => (order.push('first:start'), await gate.wait(), order.push('first:end')),
      LONG,
    );
    await gate.hasReached;
    // Act: the second call is refused the key at least once before the gate opens
    const second = nodeB.acquire(name, () => Promise.resolve(order.push('second:start')), GIVEN_BACK);
    await until(() => sentByB.takes(name).some((take) => take.answer === null));
    gate.release();
    await Promise.all([first, second]);
    // Assert
    expect(order).toEqual(['first:start', 'first:end', 'second:start']);
  });

  it('[H5P-004] two names do not wait for each other, and a name may be taken inside another', async () => {
    // Arrange: each work ends only when the other has started
    const [one, other] = [
      uniqueName('install-library:H5P.One-1.0'),
      uniqueName('install-library:H5P.Other-1.0'),
    ];
    const [startedOne, startedOther] = [pausePoint(), pausePoint()];
    // Act
    const both = Promise.all([
      nodeA.acquire(one, async () => (startedOne.release(), await startedOther.wait(), 'one'), LONG),
      nodeA.acquire(other, async () => (startedOther.release(), await startedOne.wait(), 'other'), LONG),
    ]);
    const nested = nodeB.acquire(
      `install-from-directory:${one}`,
      () => nodeB.acquire(`inner:${one}`, () => Promise.resolve('inner'), LONG),
      LONG,
    );
    // Assert
    await expect(both).resolves.toEqual(['one', 'other']);
    await expect(nested).resolves.toBe('inner');
  });

  it.each([
    ['an object', { installed: true }],
    ['nothing', undefined],
    ['the text Lumi compares a refusal with', 'occupation-time-exceeded'],
  ])('[H5P-004] the work’s value comes back as it is: %s', async (_label, value) => {
    const name = uniqueName('install-library:H5P.Value-1.0');
    expect(await nodeB.acquire(name, () => Promise.resolve(value), LONG)).toBe(value);
    await expect(nodeA.acquire(name, () => Promise.resolve('free'), GIVEN_BACK)).resolves.toBe('free');
  });

  it.each([
    ['rejects', (error: Error) => () => Promise.reject(error)],
    ['throws before it returns a promise', (error: Error) => () => { throw error; }], // prettier-ignore
  ])(
    '[H5P-004] work that %s gives the caller its own error, and the lock is free',
    async (_label, failing) => {
      const name = uniqueName('install-library:H5P.Fails-1.0');
      const error = new Error('the copy failed');
      await expect(nodeB.acquire(name, failing(error), LONG)).rejects.toBe(error);
      await expect(nodeA.acquire(name, () => Promise.resolve('free'), GIVEN_BACK)).resolves.toBe('free');
    },
  );
});
