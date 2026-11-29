/**
 * Integration tests of the two-year deletion of audit rows on PostgreSQL and Redis (D-157): the job deletes rows
 * past their 2 years from all three audit tables and keeps younger ones, logs and audits the counts only, and the
 * database function takes at most one batch per table per call.
 *
 * Spec: DATA-007, DATA-009
 */
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import type { Logger } from 'pino';
import { createPrismaClient } from '../../../src/infra/prismaClient.js';
import { connectRedis, type Redis } from '../../../src/infra/redisClient.js';
import {
  AUDIT_RETENTION_ACTION,
  AUDIT_RETENTION_BATCH,
} from '../../../src/privacy/auditRetention/auditRetention.js';
import {
  AUDIT_RETENTION_LEASE_KEY,
  AuditRetentionJob,
} from '../../../src/privacy/auditRetention/AuditRetentionJob.js';
import { describeWithServices, serviceEnv, uniqueName } from '../../support/services.js';

const DAY = 24 * 60 * 60 * 1000;
/** Two calendar years before now, moved by `days`; two days on each side cover a 29 February. */
const twoYearsAgo = (days: number): Date => {
  const moment = new Date();
  moment.setUTCFullYear(moment.getUTCFullYear() - 2);
  return new Date(moment.getTime() + days * DAY);
};

describeWithServices('[DATA-007] audit rows past their 2 years, on PostgreSQL', () => {
  const db = createPrismaClient(serviceEnv().DATABASE_URL);
  let redis: Redis;
  const mark = uniqueName('retention');
  const started = new Date();
  const info = vi.fn();
  const logger = { info, error: vi.fn(), warn: vi.fn() } as unknown as Logger;

  beforeAll(async () => {
    redis = await connectRedis(serviceEnv().REDIS_URL);
    // WHY: rows past 2 years left by an earlier, interrupted run go first, so the counts below are this file's.
    let left = 1;
    while (left > 0) {
      const [row] = await db.$queryRaw<{ n: number }[]>`
        SELECT audit_events + auth_audit_events + library_audit_events AS n
        FROM public.hvli_delete_expired_audit_rows()`;
      left = Number(row?.n ?? 0);
    }
  });

  afterAll(async () => {
    await redis.del(AUDIT_RETENTION_LEASE_KEY);
    // WHY: the test runs as the development superuser, which may tidy what it wrote; the app role may not.
    await db.auditEvent.deleteMany({ where: { targetId: mark } });
    await db.auditEvent.deleteMany({ where: { action: AUDIT_RETENTION_ACTION, at: { gte: started } } });
    await db.authAuditEvent.deleteMany({ where: { event: { startsWith: mark } } });
    await db.libraryAuditEvent.deleteMany({ where: { machineName: mark } });
    await Promise.all([redis.quit(), db.$disconnect()]);
  });

  const runJob = async () => {
    await redis.del(AUDIT_RETENTION_LEASE_KEY);
    return new AuditRetentionJob({ db, redis, logger }).runOnce();
  };

  it('[DATA-007] deletes the rows past 2 years from all three tables and keeps the younger ones', async () => {
    // Arrange: one row on each side of the limit in each table
    for (const [at, side] of [
      [twoYearsAgo(-2), 'over'],
      [twoYearsAgo(2), 'under'],
    ] as const) {
      await db.auditEvent.create({
        data: { at, action: `test.${side}`, targetType: 'Test', targetId: mark },
      });
      await db.authAuditEvent.create({ data: { at, event: `${mark}.${side}` } });
      await db.libraryAuditEvent.create({ data: { at, source: 'seed', machineName: mark, toVersion: side } });
    }
    // Act
    const outcome = await runJob();
    // Assert
    expect(outcome).toBe('ran');
    expect(await db.auditEvent.findMany({ where: { targetId: mark }, select: { action: true } })).toEqual([
      { action: 'test.under' },
    ]);
    expect(await db.authAuditEvent.count({ where: { event: `${mark}.over` } })).toBe(0);
    expect(await db.authAuditEvent.count({ where: { event: `${mark}.under` } })).toBe(1);
    expect(
      await db.libraryAuditEvent.findMany({ where: { machineName: mark }, select: { toVersion: true } }),
    ).toEqual([{ toVersion: 'under' }]);
  });

  it('[DATA-009] logs and audits the counts only, and the two agree', async () => {
    // Arrange
    info.mockClear();
    await db.authAuditEvent.create({ data: { at: twoYearsAgo(-3), event: `${mark}.counted` } });
    // Act
    await runJob();
    // Assert
    const [fields] = info.mock.calls.at(-1) as [Record<string, unknown>];
    const audits = await db.auditEvent.findMany({
      where: { action: AUDIT_RETENTION_ACTION, at: { gte: started } },
      orderBy: { at: 'desc' },
    });
    const { job, calls, ...counts } = fields;
    expect([job, typeof calls]).toEqual(['audit-retention', 'number']);
    expect(Object.values(fields).filter((value) => typeof value !== 'number')).toEqual(['audit-retention']);
    expect(audits[0]).toMatchObject({ actorUserId: null, targetType: 'AuditLog', details: counts });
    expect(audits[0]?.targetId).toBe(new Date().toISOString().slice(0, 10));
    expect(Object.keys(audits[0]?.details ?? {}).sort()).toEqual([
      'auditEvents',
      'authAuditEvents',
      'libraryAuditEvents',
    ]);
  });

  it('[DATA-007] the function takes at most one batch per table per call, and the job goes on until none is left', async () => {
    // Arrange
    const rows = Array.from({ length: AUDIT_RETENTION_BATCH + 1 }, () => ({
      at: twoYearsAgo(-5),
      event: `${mark}.batch`,
    }));
    await db.authAuditEvent.createMany({ data: rows });
    // Act
    const [first] = await db.$queryRaw<{ auth: number }[]>`
      SELECT auth_audit_events AS auth FROM public.hvli_delete_expired_audit_rows()`;
    const left = await db.authAuditEvent.count({ where: { event: `${mark}.batch` } });
    await runJob();
    // Assert
    expect([first?.auth, left]).toEqual([AUDIT_RETENTION_BATCH, 1]);
    expect(await db.authAuditEvent.count({ where: { event: `${mark}.batch` } })).toBe(0);
  });
});
