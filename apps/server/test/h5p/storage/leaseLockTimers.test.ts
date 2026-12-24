/**
 * Unit tests for RedisLeaseLock's clocks, against a stand-in client and a clock the test moves: the limit for the
 * work counts from the moment the lock is got, the lease is renewed with the call's token while the work runs and
 * not after it, a refused renewal is tried again, work that passes its limit refuses the caller, stops renewing and
 * is still answered when it ends, and a lock whose answer came too late to be renewed in time is given back unused.
 *
 * Spec: H5P-004, NFR-002
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RedisLeaseLock } from '../../../src/h5p/storage/RedisLeaseLock.js';
import { EXTEND_SCRIPT, RELEASE_SCRIPT } from '../../../src/infra/LeaseRenewal.js';
import { capturedLogger, type CapturedLogger } from '../../support/capturedLogger.js';
import { standInRedis, type StandInRedis } from '../support/standInRedis.js';

const NAME = 'install-from-directory:H5P.Column-1.18';
const after = (ms: number, value = 'installed'): Promise<string> =>
  new Promise((resolve) => setTimeout(() => resolve(value), ms));

describe("[H5P-004] RedisLeaseLock's clocks", () => {
  let redis: StandInRedis;
  let log: CapturedLogger;
  let lock: RedisLeaseLock;
  const unhandled: unknown[] = [];
  const note = (reason: unknown): number => unhandled.push(reason);

  beforeEach(() => {
    vi.useFakeTimers();
    unhandled.length = 0;
    process.on('unhandledRejection', note);
    redis = standInRedis();
    redis.onSet = () => 'OK';
    redis.onEval = () => 1;
    log = capturedLogger('warn');
    lock = new RedisLeaseLock(redis.client, log.logger);
  });

  afterEach(async () => {
    await vi.advanceTimersByTimeAsync(0);
    const timersLeft = vi.getTimerCount();
    vi.useRealTimers();
    await new Promise((resolve) => setImmediate(resolve));
    process.off('unhandledRejection', note);
    // Assert, for every test, after the clean-up: no timer is left and no rejection went without a handler
    expect(timersLeft).toBe(0);
    expect(unhandled).toEqual([]);
  });

  it('[H5P-004] the limit for the work counts from the moment the lock is got, not from the call', async () => {
    // Arrange: the lock comes after 1.5 s of waiting; the work takes 0.8 s and may take 1 s
    redis.onSet = (index) => (index < 30 ? null : 'OK');
    const work = vi.fn(() => after(800));
    // Act
    const call = lock.acquire(NAME, work, { timeout: 5_000, maxOccupationTime: 1_000 });
    await vi.advanceTimersByTimeAsync(1_500);
    expect(work).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(800);
    // Assert
    await expect(call).resolves.toBe('installed');
    expect(work).toHaveBeenCalledTimes(1);
  });

  it('[H5P-004] the lease is renewed every three seconds with the call’s token while the work runs, and not after', async () => {
    // Act: work of ten seconds
    const call = lock.acquire(NAME, () => after(10_000), { timeout: 5_000, maxOccupationTime: 60_000 });
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(call).resolves.toBe('installed');
    await vi.advanceTimersByTimeAsync(30_000);
    // Assert: three renewals of the ten-second lease, then the release, each with the token of the SET
    const { key, token } = redis.sets[0] ?? {};
    expect(redis.evals.map((one) => [one.detail, one.key, one.token])).toEqual([
      ...Array<unknown>(3).fill([EXTEND_SCRIPT, key, token]),
      [RELEASE_SCRIPT, key, token],
    ]);
    expect(log.lines).toEqual([]);
  });

  it('[H5P-004] a renewal that finds the key gone stops renewing, and the caller still gets the work’s value', async () => {
    // Arrange: the second renewal and the release find another value in the key
    redis.onEval = () => (redis.evals.length === 0 ? 1 : 0);
    // Act
    const call = lock.acquire(NAME, () => after(20_000), { timeout: 5_000, maxOccupationTime: 60_000 });
    await vi.advanceTimersByTimeAsync(20_000);
    // Assert: no third renewal, the value, and one warning line that the lock was lost
    await expect(call).resolves.toBe('installed');
    expect(redis.ran(EXTEND_SCRIPT)).toHaveLength(2);
    expect(log.lines.map((line) => (JSON.parse(line) as { msg: string }).msg)).toEqual([
      'library lock: the lock was lost while its work ran',
    ]);
  });

  it.each([
    ['ends', (): Promise<string> => after(20_000), []],
    [
      'fails',
      (): Promise<string> => after(20_000).then(() => Promise.reject(new Error('the copy failed'))),
      ['warn'],
    ],
  ])(
    '[H5P-004][NFR-002] work that passes its limit refuses the caller and stops renewing; when it %s later it is answered',
    async (_label, work, later) => {
      // Act: the work may take seven seconds and takes twenty
      const call = lock
        .acquire(NAME, work, { timeout: 5_000, maxOccupationTime: 7_000 })
        .catch((error: Error) => error.message);
      await vi.advanceTimersByTimeAsync(7_000);
      const refusedWith = await call;
      const atRefusal = [redis.ran(EXTEND_SCRIPT).length, redis.ran(RELEASE_SCRIPT).length];
      await vi.advanceTimersByTimeAsync(13_000);
      // Assert: Lumi's word; two renewals before the limit and none after; the key is not deleted while the work
      // still runs, only when it has ended; one error line
      expect(refusedWith).toBe('occupation-time-exceeded');
      expect([...atRefusal, redis.ran(EXTEND_SCRIPT).length]).toEqual([2, 0, 2]);
      expect(redis.ran(RELEASE_SCRIPT).map((one) => one.token)).toEqual([redis.sets[0]?.token]);
      expect(log.lines.map((line) => (JSON.parse(line) as { level: string }).level)).toEqual([
        'error',
        ...later,
      ]);
      expect(log.lines.join('')).not.toContain(redis.sets[0]?.token);
    },
  );

  it('[H5P-004][NFR-002] a renewal that Redis refuses is tried again at the next interval', async () => {
    // Arrange: the first renewal is refused
    redis.onEval = () => (redis.evals.length === 0 ? new Error('Socket closed unexpectedly') : 1);
    // Act: work of ten seconds
    const call = lock.acquire(NAME, () => after(10_000), { timeout: 5_000, maxOccupationTime: 60_000 });
    await vi.advanceTimersByTimeAsync(10_000);
    // Assert: renewals at three, six and nine seconds, and nothing logged
    await expect(call).resolves.toBe('installed');
    expect(redis.ran(EXTEND_SCRIPT)).toHaveLength(3);
    expect(log.lines).toEqual([]);
  });

  it.each([
    ['twelve seconds, past its lease, is given back; the caller asks again and gets it', 12_000, 'OK' as const, 'installed', [2]], // prettier-ignore
    ['twelve seconds is given back; the caller is refused when its wait runs out', 12_000, undefined, 'timeout', []], // prettier-ignore
    ['a millisecond more than a renewal interval is given back', 3_001, 'OK' as const, 'installed', [2]],
  ])('[H5P-004] a lock whose answer took %s', async (_label, lateBy, next, outcome, startedAfter) => {
    // Arrange: Redis answers the first SET late; the give-back finds the key gone
    redis.onSet = (index) => (index === 0 ? undefined : next);
    const setsWhenGivenBack: number[] = [];
    redis.onEval = () => (setsWhenGivenBack.push(redis.sets.length), redis.evals.length === 0 ? 0 : 1);
    const setsWhenStarted: number[] = [];
    const work = (): Promise<string> => (
      setsWhenStarted.push(redis.sets.length),
      Promise.resolve('installed')
    );
    // Act
    const call = lock
      .acquire(NAME, work, { timeout: 20_000, maxOccupationTime: 60_000 })
      .catch((error: Error) => error.message);
    await vi.advanceTimersByTimeAsync(lateBy);
    redis.sets[0]?.answer('OK');
    await vi.advanceTimersByTimeAsync(20_000 - lateBy);
    // Assert: no work on the late lock, only on one got by a second SET; the late lock is given back with its
    // token before the key is asked for again, without a log line
    expect(await call).toBe(outcome);
    expect(setsWhenStarted).toEqual(startedAfter);
    expect(setsWhenGivenBack[0]).toBe(1);
    expect(redis.ran(RELEASE_SCRIPT)[0]?.token).toBe(redis.sets[0]?.token);
    expect(redis.sets).toHaveLength(2);
    expect(log.lines).toEqual([]);
  });

  it('[H5P-004] a lock whose answer took exactly a renewal interval is used', async () => {
    // Arrange: Redis answers the SET after three seconds
    redis.onSet = () => undefined;
    // Act
    const call = lock.acquire(NAME, () => after(0), { timeout: 20_000, maxOccupationTime: 60_000 });
    await vi.advanceTimersByTimeAsync(3_000);
    redis.sets[0]?.answer('OK');
    await vi.advanceTimersByTimeAsync(0);
    // Assert: the work ran on that lock, which was released once, after the work
    await expect(call).resolves.toBe('installed');
    expect([redis.sets.length, redis.ran(RELEASE_SCRIPT).length]).toEqual([1, 1]);
  });

  it('[H5P-004] work that ends just inside its limit keeps its value, although the release is never answered', async () => {
    // Arrange
    redis.onEval = () => undefined;
    // Act: the limit passes while the release is waited for
    const call = lock.acquire(NAME, () => after(999), { timeout: 5_000, maxOccupationTime: 1_000 });
    await vi.advanceTimersByTimeAsync(999 + 1_000);
    // Assert
    await expect(call).resolves.toBe('installed');
  });
});
