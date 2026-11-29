/**
 * Unit tests of when the deletion of audit rows past 2 years runs, and of a run whose own audit row cannot be written
 * (D-157): a server that restarts often still runs it, and rows gone without their audit row are named in the log.
 *
 * Spec: DATA-007, DATA-009
 */
import type { Logger } from 'pino';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  deleteExpiredAuditRows,
  type AuditRetentionDatabase,
} from '../../../src/privacy/auditRetention/auditRetention.js';
import {
  AUDIT_RETENTION_FIRST_RUN_MS,
  AUDIT_RETENTION_INTERVAL_MS,
  AuditRetentionJob,
} from '../../../src/privacy/auditRetention/AuditRetentionJob.js';

const NOW = new Date('2028-09-01T00:30:00Z');
const MINUTE = 60_000;

/** A database whose function deletes the given rows once, and whose audit table may refuse the run's row. */
const database = (counts: readonly [number, number, number], refuse = false) => {
  const queryRaw = vi
    .fn()
    .mockResolvedValueOnce([
      { auditEvents: counts[0], authAuditEvents: counts[1], libraryAuditEvents: counts[2] },
    ])
    .mockResolvedValue([{ auditEvents: 0, authAuditEvents: 0, libraryAuditEvents: 0 }]);
  const create = refuse
    ? vi.fn().mockRejectedValue(new Error('connection lost'))
    : vi.fn().mockResolvedValue({});
  return {
    db: { $queryRaw: queryRaw, auditEvent: { create } } as unknown as AuditRetentionDatabase,
    queryRaw,
  };
};

describe('[DATA-007] when the deletion of audit rows past 2 years runs', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('[DATA-007] the first run comes a few minutes after the start, then one every hour', async () => {
    // Arrange
    vi.useFakeTimers({ now: NOW });
    const { db, queryRaw } = database([0, 0, 0]);
    const redis = { set: vi.fn().mockResolvedValue('OK') };
    const logger = { info: vi.fn(), error: vi.fn() } as unknown as Logger;
    const job = new AuditRetentionJob({ db, redis, logger });
    // Act
    job.start();
    await vi.advanceTimersByTimeAsync(AUDIT_RETENTION_FIRST_RUN_MS - 1);
    const before = queryRaw.mock.calls.length;
    await vi.advanceTimersByTimeAsync(1);
    const first = queryRaw.mock.calls.length;
    await vi.advanceTimersByTimeAsync(AUDIT_RETENTION_INTERVAL_MS);
    job.stop();
    await vi.advanceTimersByTimeAsync(3 * AUDIT_RETENTION_INTERVAL_MS);
    // Assert
    expect(AUDIT_RETENTION_FIRST_RUN_MS).toBe(5 * MINUTE);
    expect([before, first, queryRaw.mock.calls.length]).toEqual([0, 1, 2]);
  });

  it('[DATA-007] a stop before the first run cancels it', async () => {
    // Arrange
    vi.useFakeTimers({ now: NOW });
    const { db, queryRaw } = database([0, 0, 0]);
    const job = new AuditRetentionJob({
      db,
      redis: { set: vi.fn().mockResolvedValue('OK') },
      logger: { info: vi.fn(), error: vi.fn() } as unknown as Logger,
    });
    // Act
    job.start();
    job.stop();
    await vi.advanceTimersByTimeAsync(AUDIT_RETENTION_FIRST_RUN_MS + AUDIT_RETENTION_INTERVAL_MS);
    // Assert
    expect(queryRaw).not.toHaveBeenCalled();
  });

  it('[DATA-009] rows deleted without their audit row are named, by count only, in the failure', async () => {
    // Arrange
    const { db } = database([2, 7, 1], true);
    // Act
    const failure = await deleteExpiredAuditRows(db, NOW).then(
      () => undefined,
      (error: unknown) => error as Error,
    );
    // Assert
    expect(failure?.message).toBe(
      'audit rows deleted, but their audit.retention row was not written: auditEvents 2, ' +
        'authAuditEvents 7, libraryAuditEvents 1',
    );
    expect((failure?.cause as Error | undefined)?.message).toBe('connection lost');
  });
});
