/**
 * Unit tests of a leased job's first run (D-189): a job may run a few minutes after the start and still runs at
 * every regular tick after it, since the first run's lease lasts only until the node's next tick. The Redis here
 * keeps a lease until its time is up, on the fake clock, as the real one does.
 *
 * Spec: DATA-007, PROD-016, LTI-002
 */
import type { Logger } from 'pino';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ARCHIVE_REMOVAL_FIRST_RUN_MS,
  ARCHIVE_REMOVAL_INTERVAL_MS,
  ArchivedContentRemovalJob,
} from '../../src/content/ArchivedContentRemovalJob.js';
import { LeasedIntervalJob } from '../../src/jobs/LeasedIntervalJob.js';
import type { AuditRetentionDatabase } from '../../src/privacy/auditRetention/auditRetention.js';
import {
  AUDIT_RETENTION_FIRST_RUN_MS,
  AUDIT_RETENTION_INTERVAL_MS,
  AuditRetentionJob,
} from '../../src/privacy/auditRetention/AuditRetentionJob.js';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const logger = { info: vi.fn(), error: vi.fn() } as unknown as Logger;

/** A Redis whose `SET NX PX` holds the lease until its time is up, on the fake clock. */
const leasingRedis = () => {
  let until = 0;
  const leases: number[] = [];
  const set = vi.fn(async (_key: string, _value: string, options: { PX: number }) => {
    if (Date.now() < until) return null;
    until = Date.now() + options.PX;
    leases.push(options.PX);
    return 'OK';
  });
  return { set: set as never, leases };
};

describe('[DATA-007] a leased job’s first run', () => {
  afterEach(() => vi.useRealTimers());

  it('[LTI-002] a job with a first run runs then, and at every regular tick after the start', async () => {
    // Arrange
    vi.useFakeTimers({ now: new Date('2028-09-01T00:00:00Z') });
    const redis = leasingRedis();
    const ran: number[] = [];
    const run = async () => void ran.push(Date.now() - Date.parse('2028-09-01T00:00:00Z'));
    const job = new LeasedIntervalJob({
      name: 'test-job',
      label: 'test job',
      leaseKey: 'hvli:test:first',
      intervalMs: HOUR,
      firstRunMs: 5 * MINUTE,
      redis,
      run,
      logger,
    });
    // Act
    job.start();
    job.start();
    await vi.advanceTimersByTimeAsync(3 * HOUR + MINUTE);
    job.stop();
    // Assert
    expect(ran).toEqual([5 * MINUTE, HOUR, 2 * HOUR, 3 * HOUR]);
    expect(redis.leases[0]).toBe(Math.floor(55 * MINUTE * 0.99));
    expect(redis.leases[1]).toBe(Math.floor(HOUR * 0.99));
  });

  it('[LTI-002] a stop cancels a first run that has not come, and one as long as the interval is never set', async () => {
    // Arrange
    vi.useFakeTimers();
    const run = vi.fn(async () => undefined);
    const options = { name: 't', label: 't', leaseKey: 'hvli:test:first', intervalMs: HOUR, run, logger };
    const stopped = new LeasedIntervalJob({ ...options, firstRunMs: 5 * MINUTE, redis: leasingRedis() });
    const late = new LeasedIntervalJob({ ...options, firstRunMs: HOUR, redis: leasingRedis() });
    // Act
    stopped.start();
    stopped.stop();
    late.start();
    await vi.advanceTimersByTimeAsync(HOUR + MINUTE);
    late.stop();
    // Assert
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('[DATA-007] the audit rows’ deletion runs five minutes after a start and at every hourly tick, the first too', async () => {
    // Arrange
    vi.useFakeTimers({ now: new Date('2028-09-01T00:30:00Z') });
    const queryRaw = vi
      .fn()
      .mockResolvedValue([{ auditEvents: 0, authAuditEvents: 0, libraryAuditEvents: 0 }]);
    const db = { $queryRaw: queryRaw, auditEvent: { create: vi.fn() } } as unknown as AuditRetentionDatabase;
    const job = new AuditRetentionJob({ db, redis: leasingRedis(), logger });
    // Act
    job.start();
    await vi.advanceTimersByTimeAsync(AUDIT_RETENTION_FIRST_RUN_MS);
    const first = queryRaw.mock.calls.length;
    await vi.advanceTimersByTimeAsync(3 * AUDIT_RETENTION_INTERVAL_MS);
    job.stop();
    // Assert
    expect([first, queryRaw.mock.calls.length]).toEqual([1, 4]);
  });

  it('[PROD-016] the removal of archived activities runs ten minutes after a start and then every hour', async () => {
    // Arrange
    vi.useFakeTimers({ now: new Date('2028-09-01T00:30:00Z') });
    const findMany = vi.fn().mockResolvedValue([]);
    const job = new ArchivedContentRemovalJob({
      db: { h5PContent: { findMany } } as never,
      deleter: { removeArchived: vi.fn() },
      remove: vi.fn(),
      redis: leasingRedis(),
      logger,
    });
    // Act
    job.start();
    await vi.advanceTimersByTimeAsync(ARCHIVE_REMOVAL_FIRST_RUN_MS - 1);
    const before = findMany.mock.calls.length;
    await vi.advanceTimersByTimeAsync(1);
    const first = findMany.mock.calls.length;
    await vi.advanceTimersByTimeAsync(2 * ARCHIVE_REMOVAL_INTERVAL_MS);
    job.stop();
    // Assert
    expect(ARCHIVE_REMOVAL_FIRST_RUN_MS).toBe(10 * MINUTE);
    expect([before, first, findMany.mock.calls.length]).toEqual([0, 1, 3]);
  });
});
