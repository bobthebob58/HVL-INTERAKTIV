/**
 * Integration tests for the removal of archived activities (D-181): an activity archived 30 days or more before the
 * run is removed as a delete removed it, under its write lock and with `content.delete` and no actor; one archived
 * less than 30 days ago, a live one and one restored after the job listed it stay; a removal that fails leaves the
 * others to go, even when failures would fill the batch; and the leased hourly job runs it and logs only the counts.
 * The run's moment is in 2001, so the job never reaches activities other test files archive now.
 *
 * Spec: PROD-016, DATA-007
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  ARCHIVE_REMOVAL_LEASE_KEY,
  ARCHIVE_RETENTION_MS,
  ArchivedContentRemovalJob,
  removeExpiredArchives,
} from '../../src/content/ArchivedContentRemovalJob.js';
import { ContentDeleter } from '../../src/content/ContentDeleter.js';
import { InProcessContentWriteLock } from '../../src/content/ContentWriteLock.js';
import { connectRedis, type Redis } from '../../src/infra/redisClient.js';
import { openApiTestbed, type TestPrincipal } from '../support/apiTestbed.js';
import { capturedLogger } from '../support/capturedLogger.js';
import { describeWithServices, serviceEnv } from '../support/services.js';

const NOW = new Date('2001-02-01T12:00:00Z');
const daysBefore = (days: number) => new Date(NOW.getTime() - days * 86_400_000);

describeWithServices('[PROD-016] the removal of archived activities after 30 days', () => {
  const tb = openApiTestbed();
  let redis: Redis;
  let owner: TestPrincipal;
  const removed: string[] = [];

  /** Removes the row as the storage's delete does (its files are the storage's own test). */
  const remove = async (contentId: string) => {
    removed.push(contentId);
    await tb.db.h5PContent.delete({ where: { id: contentId } });
  };
  const deps = () => ({
    db: tb.db,
    deleter: new ContentDeleter({ db: tb.db, writeLock: new InProcessContentWriteLock() }),
    remove,
  });
  const archivedOn = async (at: Date | null, status: 'draft' | 'published' = 'draft') => {
    const id = await tb.content(owner.principal.userId, { status });
    await tb.db.h5PContent.update({ where: { id }, data: { archivedAt: at } });
    return id;
  };
  const exists = async (id: string) => (await tb.db.h5PContent.count({ where: { id } })) === 1;

  beforeAll(async () => {
    redis = await connectRedis(serviceEnv().REDIS_URL);
    owner = await tb.principal('author');
  });
  afterAll(async () => {
    await redis.quit();
    await tb.close();
  });

  it('[PROD-016] removes what was archived 30 days or more ago, and keeps a newer archive and a live activity', async () => {
    // Arrange
    const expired = await archivedOn(daysBefore(31), 'published');
    const exactly = await archivedOn(new Date(NOW.getTime() - ARCHIVE_RETENTION_MS));
    const recent = await archivedOn(daysBefore(29));
    const live = await archivedOn(null);
    // Act
    const { removed: count, failed } = await removeExpiredArchives(deps(), NOW);
    // Assert
    expect([count >= 2, failed]).toEqual([true, 0]);
    expect([await exists(expired), await exists(exactly)]).toEqual([false, false]);
    expect([await exists(recent), await exists(live)]).toEqual([true, true]);
    expect(removed).not.toContain(recent);
    await tb.db.h5PContent.update({ where: { id: recent }, data: { archivedAt: null } });
  });

  it('[DATA-007] each removal writes content.delete with no actor, the owner and the status it had', async () => {
    // Arrange
    const expired = await archivedOn(daysBefore(40), 'published');
    // Act
    await removeExpiredArchives(deps(), NOW);
    // Assert
    const events = await tb.db.auditEvent.findMany({
      where: { action: 'content.delete', targetId: expired },
      select: { actorUserId: true, details: true },
    });
    expect(events).toEqual([
      { actorUserId: null, details: { ownerUserId: owner.principal.userId, status: 'published' } },
    ]);
  });

  it('[PROD-016] an activity restored after the job listed it is left as it is, with nothing recorded', async () => {
    // Arrange
    const restored = await archivedOn(daysBefore(31));
    await tb.db.h5PContent.update({ where: { id: restored }, data: { archivedAt: null } });
    const cutoff = new Date(NOW.getTime() - ARCHIVE_RETENTION_MS);
    // Act
    const outcome = await deps().deleter.removeArchived(restored, cutoff, () => remove(restored));
    // Assert
    expect([outcome, await exists(restored)]).toEqual([false, true]);
    expect(await tb.db.auditEvent.count({ where: { action: 'content.delete', targetId: restored } })).toBe(0);
  });

  it('[PROD-016] a removal that fails is counted and left for the next run, and the others still go', async () => {
    // Arrange
    const failing = await archivedOn(daysBefore(60));
    const other = await archivedOn(daysBefore(59));
    const refusing = {
      ...deps(),
      remove: (id: string) => (id === failing ? Promise.reject(new Error('S3')) : remove(id)),
    };
    // Act
    const counts = await removeExpiredArchives(refusing, NOW);
    // Assert
    expect(counts.failed).toBe(1);
    expect([await exists(failing), await exists(other)]).toEqual([true, false]);
    await tb.db.h5PContent.update({ where: { id: failing }, data: { archivedAt: null } });
  });

  it('[PROD-016] activities that keep failing do not hold back the rest of the run', async () => {
    // Arrange: the two oldest fail every time; with a batch of two, the third must still go
    const stuck = [await archivedOn(daysBefore(9000)), await archivedOn(daysBefore(8999))];
    const next = await archivedOn(daysBefore(8998));
    const refusing = {
      ...deps(),
      remove: (id: string) => (stuck.includes(id) ? Promise.reject(new Error('S3')) : remove(id)),
    };
    // Act
    const counts = await removeExpiredArchives(refusing, NOW, 2);
    // Assert
    expect([counts.failed, await exists(next)]).toEqual([2, false]);
    await tb.db.h5PContent.updateMany({ where: { id: { in: stuck } }, data: { archivedAt: null } });
  });

  it('[PROD-016] the leased hourly job runs the removal and logs only the count', async () => {
    // Arrange
    await redis.del(ARCHIVE_REMOVAL_LEASE_KEY);
    const expired = await archivedOn(daysBefore(35));
    const { logger, lines } = capturedLogger();
    const job = new ArchivedContentRemovalJob({ ...deps(), redis, logger, clock: () => NOW });
    // Act
    await job.runOnce();
    // Assert
    expect(await exists(expired)).toBe(false);
    const text = lines.join('');
    expect(text).toMatch(/"removed":\d+,"failed":0/);
    expect(text).not.toContain(expired);
    expect(text).not.toContain(owner.principal.userId);
  });
});
