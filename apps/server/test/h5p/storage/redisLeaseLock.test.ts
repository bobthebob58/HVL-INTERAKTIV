/**
 * Unit tests for RedisLeaseLock against a stand-in client whose answers the test holds: which commands the lock
 * sends, what a caller gets when a `SET` is never answered, answered late or refused, and that a release that
 * fails, is lost or is never answered leaves the work's outcome as it was and says so in the log without the token.
 *
 * Spec: H5P-004, NFR-002
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { H5P_LOCK_PREFIX, RedisLeaseLock } from '../../../src/h5p/storage/RedisLeaseLock.js';
import { RELEASE_SCRIPT } from '../../../src/infra/LeaseRenewal.js';
import { capturedLogger, type CapturedLogger } from '../../support/capturedLogger.js';
import { standInRedis, type StandInRedis } from '../support/standInRedis.js';

const NAME = 'install-library:H5P.Blanks-1.14';
const LIMITS = { timeout: 300, maxOccupationTime: 60_000 };

describe('[H5P-004] RedisLeaseLock, command by command', () => {
  let redis: StandInRedis;
  let log: CapturedLogger;
  let lock: RedisLeaseLock;
  const unhandled: unknown[] = [];
  const note = (reason: unknown): number => unhandled.push(reason);
  const work = vi.fn(() => Promise.resolve('installed'));

  beforeEach(() => {
    vi.useFakeTimers();
    unhandled.length = 0;
    process.on('unhandledRejection', note);
    work.mockClear();
    redis = standInRedis();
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

  it('[H5P-004] takes the key with SET NX PX under hvli:h5p:lock:, runs the work once and deletes its own key', async () => {
    // Arrange
    redis.onSet = () => 'OK';
    redis.onEval = () => 1;
    // Act
    const values = [await lock.acquire(NAME, work, LIMITS), await lock.acquire(NAME, work, LIMITS)];
    // Assert: one SET and one compare-and-delete per call, on the prefixed key, each call with a token of its own
    expect(values).toEqual(['installed', 'installed']);
    expect(H5P_LOCK_PREFIX).toBe('hvli:h5p:lock:');
    expect(redis.sets.map((set) => [set.key, set.detail])).toEqual(
      Array(2).fill([`hvli:h5p:lock:${NAME}`, { NX: true, PX: 10_000 }]),
    );
    expect(redis.evals.map((one) => [one.key, one.detail, one.token])).toEqual(
      redis.sets.map((set) => [set.key, RELEASE_SCRIPT, set.token]),
    );
    expect(redis.sets[0]?.token).toMatch(/^[0-9a-f-]{36}$/);
    expect(redis.sets[1]?.token).not.toBe(redis.sets[0]?.token);
    expect(work).toHaveBeenCalledTimes(2);
    expect(log.lines).toEqual([]);
  });

  it.each([
    ['gives the lock', 'OK' as const, 1],
    ['does not give the lock', null, 0],
    ['is an error', new Error('Socket closed unexpectedly'), 0],
  ])(
    '[H5P-004][NFR-002] a SET that is never answered in time refuses the caller on time; a late answer that %s',
    async (_label, late, givenBack) => {
      // Arrange: Redis does not answer the SET
      redis.onEval = () => 1;
      const outcome = lock.acquire(NAME, work, LIMITS).then(() => 'answered', (error: Error) => error.message); // prettier-ignore
      // Act: the wait passes, then the answer comes
      await vi.advanceTimersByTimeAsync(LIMITS.timeout);
      const refusedWith = await outcome;
      if (late instanceof Error) redis.sets[0]?.refuse(late);
      else redis.sets[0]?.answer(late);
      await vi.advanceTimersByTimeAsync(5_000);
      // Assert: Lumi's word on time, no further SET, the work never started, and a lock nobody uses is given back
      expect(refusedWith).toBe('timeout');
      expect(redis.sets).toHaveLength(1);
      expect(work).not.toHaveBeenCalled();
      expect(redis.evals.map((one) => [one.detail, one.token])).toEqual(
        Array(givenBack).fill([RELEASE_SCRIPT, redis.sets[0]?.token]),
      );
    },
  );

  it.each([
    ['at the first try', 0, false],
    ['while it waits', 2, false],
    ['at the first try, by a client that throws at the call', 0, true],
    ['while it waits, by a client that throws at the call', 2, true],
  ])(
    '[H5P-004][NFR-002] a refused SET %s gives the caller that error, and nothing is sent after it',
    async (_label, at, thrown) => {
      // Arrange
      const refusal = new Error('The client is closed');
      let asked = 0;
      redis.onSet = (index) => {
        asked += 1;
        if (thrown && index >= at) throw refusal;
        return index < at ? null : refusal;
      };
      // Act
      const call = lock.acquire(NAME, work, LIMITS).catch((error: unknown) => error);
      await vi.advanceTimersByTimeAsync(at * 50);
      // Assert
      expect(await call).toBe(refusal);
      await vi.advanceTimersByTimeAsync(5_000);
      expect(asked).toBe(at + 1);
      expect(redis.evals).toEqual([]);
      expect(work).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['is never answered', undefined, 'library lock: the release was not answered in time', false],
    [
      'is refused',
      new Error('Socket closed unexpectedly'),
      'library lock: the lock could not be released',
      true,
    ],
    ['throws at the call', 'throws' as const, 'library lock: the lock could not be released', true],
    ['finds the key gone', 0, 'library lock: the lock was lost while its work ran', false],
  ])(
    '[H5P-004][NFR-002] a release that %s leaves the work’s value and its error as they were',
    async (_label, release, message, withError) => {
      // Arrange
      redis.onSet = () => 'OK';
      redis.onEval = () => {
        if (release === 'throws') throw new Error('The client is closed');
        return release;
      };
      const failure = new Error('the copy failed');
      // Act: one call whose work succeeds, one whose work fails
      const succeeded = lock.acquire(NAME, work, LIMITS);
      const failed = lock
        .acquire(NAME, () => Promise.reject(failure), LIMITS)
        .catch((error: unknown) => error);
      await vi.advanceTimersByTimeAsync(1_000);
      // Assert: both outcomes unchanged, one warning line each with the lock's name, and never the token
      expect(await succeeded).toBe('installed');
      expect(await failed).toBe(failure);
      const lines = log.lines.map((line) => JSON.parse(line) as { level: string; msg: string; lock: string });
      expect(lines.map((line) => [line.level, line.msg, line.lock, 'err' in line])).toEqual(
        Array(2).fill(['warn', message, NAME, withError]),
      );
      for (const set of redis.sets) expect(log.lines.join('')).not.toContain(set.token);
    },
  );

  it('[H5P-004] the call waits for the release to be answered, and ends when it is', async () => {
    // Arrange: the release is answered half a second after it was sent
    redis.onSet = () => 'OK';
    let ended = false;
    // Act
    const call = lock.acquire(NAME, work, LIMITS).finally(() => (ended = true));
    await vi.advanceTimersByTimeAsync(500);
    const endedBeforeTheAnswer = ended;
    redis.evals[0]?.answer(1);
    await vi.advanceTimersByTimeAsync(0);
    // Assert
    expect([endedBeforeTheAnswer, ended]).toEqual([false, true]);
    await expect(call).resolves.toBe('installed');
    expect(log.lines).toEqual([]);
  });

  it.each([
    { renewMs: 10_000 },
    { renewMs: 0 },
    { leaseMs: Number.NaN },
    { pollMs: 0 },
    { releaseWaitMs: 0 },
  ])('[H5P-004] a timing no lease can be kept with is refused when the lock is built: %o', (wrong) => {
    const timing = { leaseMs: 10_000, renewMs: 3_000, pollMs: 50, releaseWaitMs: 1_000, ...wrong };
    expect(() => new RedisLeaseLock(redis.client, undefined, timing)).toThrow(RangeError);
  });
});
