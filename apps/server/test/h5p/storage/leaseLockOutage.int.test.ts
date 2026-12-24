/**
 * Integration tests for the library-install lock while Redis cannot be reached, through a relay to the real test
 * Redis that the test cuts: the caller is refused at once and its work never runs, whether Redis went away before
 * the call or while it waited; work that ended while Redis was away still gives its value; and no promise
 * rejection is left without a handler, which would end the server process (src/server/processFaults.ts).
 *
 * Spec: H5P-004, NFR-002
 */
import type { ILockProvider } from '@lumieducation/h5p-server';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { DEFAULT_LEASE_LOCK_TIMING } from '../../../src/h5p/storage/RedisLeaseLock.js';
import { connectRedis, type Redis } from '../../../src/infra/redisClient.js';
import { outcomeWithin, Relay, until } from '../../infra/support/redisRelay.js';
import { capturedLogger } from '../../support/capturedLogger.js';
import { pausePoint } from '../../support/pausePoints.js';
import { describeWithServices, serviceEnv, uniqueName } from '../../support/services.js';
import { lockProviderOn, recordingRedis, type RecordingRedis } from '../support/recordingRedis.js';

const LONG = { timeout: 10_000, maxOccupationTime: 10_000 };
const aTurn = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

describeWithServices('[H5P-004] the library-install lock while Redis is away', () => {
  let relay: Relay;
  let direct: Redis;
  let throughRelay: Redis;
  let sent: RecordingRedis;
  let steady: ILockProvider;
  let cut: ILockProvider;
  const log = capturedLogger('warn');
  const unhandled: unknown[] = [];
  const note = (reason: unknown): number => unhandled.push(reason);

  beforeAll(async () => {
    const url = new URL(serviceEnv().REDIS_URL);
    relay = new Relay(url);
    await relay.open();
    direct = await connectRedis(url.href);
    throughRelay = await connectRedis(
      Object.assign(new URL(url.href), { hostname: '127.0.0.1', port: relay.port }).href,
    );
    sent = recordingRedis(throughRelay);
    steady = lockProviderOn(direct);
    cut = lockProviderOn(sent.client, log.logger);
  });

  beforeEach(() => {
    unhandled.length = 0;
    process.on('unhandledRejection', note);
  });

  afterEach(async () => {
    await relay.open();
    await until(() => throughRelay.isReady);
    await aTurn();
    process.off('unhandledRejection', note);
    // Assert, for every test: nothing was rejected without a handler, also after the test's own check
    expect(unhandled).toEqual([]);
  });

  afterAll(async () => {
    await Promise.all([direct.quit(), throughRelay.quit()]);
    await relay.cut();
  });

  it('[H5P-004][NFR-002] with Redis away the caller is refused at once and its work never runs', async () => {
    // Arrange
    const name = uniqueName('install-library:H5P.Away-1.0');
    const work = vi.fn(() => Promise.resolve('ran'));
    await relay.cut();
    await until(() => !throughRelay.isReady);
    // Act: a wait of ten seconds that must not be used
    const call = cut.acquire(name, work, LONG);
    const outcome = await outcomeWithin(call, 2000);
    await aTurn();
    // Assert
    expect(outcome).toBe('refused');
    await expect(call).rejects.toThrow(/offline|closed|socket/i);
    expect(work).not.toHaveBeenCalled();
    expect(unhandled).toEqual([]);
  });

  it('[H5P-004][NFR-002] when Redis goes away while a caller waits, it is refused and its work never runs', async () => {
    // Arrange: another node holds the lock, and the caller has been refused the key once
    const name = uniqueName('install-library:H5P.Cut-1.0');
    const gate = pausePoint();
    const held = steady.acquire(name, gate.wait, LONG);
    await gate.hasReached;
    const work = vi.fn(() => Promise.resolve('ran'));
    const call = cut.acquire(name, work, LONG);
    await until(() => sent.takes(name).some((take) => take.answer === null));
    // Act
    await relay.cut();
    const outcome = await outcomeWithin(call, 8000);
    await aTurn();
    // Assert: refused with the client's error well inside its ten-second wait, not with the wait's own `timeout`
    expect(outcome).toBe('refused');
    await expect(call).rejects.not.toThrow(/^timeout$/);
    expect(work).not.toHaveBeenCalled();
    expect(unhandled).toEqual([]);
    gate.release();
    await held;
  });

  it('[H5P-004][NFR-002] work that ends while Redis is away still gives the caller its value', async () => {
    // Arrange: the work holds the lock and stops at a gate
    const name = uniqueName('install-library:H5P.Done-1.0');
    const gate = pausePoint();
    const call = cut.acquire(name, async () => (await gate.wait(), 'installed'), LONG);
    await gate.hasReached;
    // Act: Redis goes away, then the work ends
    await relay.cut();
    await until(() => !throughRelay.isReady);
    gate.release();
    const outcome = await outcomeWithin(call, 8000);
    await aTurn();
    // Assert: the value, although the lock could not be given back, which one warning line says; the key runs out
    // by itself within a lease
    expect(outcome).toBe('answered');
    await expect(call).resolves.toBe('installed');
    expect(unhandled).toEqual([]);
    const lines = log.lines.filter((line) => line.includes(name));
    expect(lines.map((line) => (JSON.parse(line) as { msg: string }).msg)).toEqual([
      expect.stringMatching(
        /^library lock: the (lock could not be released|release was not answered in time)$/,
      ),
    ]);
    const key = sent.takes(name)[0]?.key ?? '';
    expect(await direct.pTTL(key)).toBeGreaterThan(0);
    expect(await direct.pTTL(key)).toBeLessThanOrEqual(DEFAULT_LEASE_LOCK_TIMING.leaseMs);
  });
});
