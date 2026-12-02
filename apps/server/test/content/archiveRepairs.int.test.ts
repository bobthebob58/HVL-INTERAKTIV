/**
 * Integration tests of the archive repairs of step 70 (D-189): a restore is refused before the activity's write lock
 * is taken and decided again under it; a removal that fails says why in the log; a removal whose audit row cannot be
 * written is logged and counts as removed; and the removal job as the server wires it removes the files, then the
 * row, while it holds the activity's Redis lock. The run's moment is in 2040 and the job sees this file's owner only,
 * so it never reaches activities other test files archive.
 *
 * Spec: PROD-016, H5P-006, DATA-007
 */
import { Readable } from 'node:stream';
import { ListObjectsV2Command, type S3Client } from '@aws-sdk/client-s3';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import {
  ARCHIVE_REMOVAL_LEASE_KEY,
  removeExpiredArchives,
  serverArchiveRemovalJob,
} from '../../src/content/ArchivedContentRemovalJob.js';
import { ContentArchiver } from '../../src/content/ContentArchiver.js';
import { ContentDeleter } from '../../src/content/ContentDeleter.js';
import { InProcessContentWriteLock, writeLockKey } from '../../src/content/ContentWriteLock.js';
import { PrismaContentStorage } from '../../src/h5p/storage/PrismaContentStorage.js';
import { S3ContentFileStore } from '../../src/h5p/storage/S3ContentFileStore.js';
import type { Database } from '../../src/infra/prismaClient.js';
import { connectRedis, type Redis } from '../../src/infra/redisClient.js';
import { openApiTestbed, type TestPrincipal } from '../support/apiTestbed.js';
import { capturedLogger } from '../support/capturedLogger.js';
import { describeWithServices, serviceEnv } from '../support/services.js';
import { createTestBucket, removeTestBucket } from '../support/storageFixtures.js';

const NOW = new Date('2040-02-01T12:00:00Z');
const LONG_AGO = new Date('2039-12-01T12:00:00Z');

describeWithServices('[PROD-016] the archive repairs of step 70', () => {
  const tb = openApiTestbed();
  let redis: Redis;
  let s3: S3Client;
  let bucket: string;
  let owner: TestPrincipal;
  let ownDb: Database;

  const archived = async (at: Date, options: { coAuthors?: string[] } = {}) => {
    const id = await tb.content(owner.principal.userId, options);
    await tb.db.h5PContent.update({ where: { id }, data: { archivedAt: at } });
    return id;
  };
  const exists = async (id: string) => (await tb.db.h5PContent.count({ where: { id } })) === 1;
  const logged = (lines: string[]) => lines.map((line) => JSON.parse(line) as Record<string, unknown>);

  beforeAll(async () => {
    redis = await connectRedis(serviceEnv().REDIS_URL);
    ({ s3, bucket } = await createTestBucket('archive-repairs'));
    owner = await tb.principal('author');
    const ownerUserId = owner.principal.userId;
    // WHY: the job lists every activity whose 30 days are over; in the shared test database it sees this owner's only.
    const findMany = (args: { where?: object }) =>
      tb.db.h5PContent.findMany({ ...args, where: { ...args.where, ownerUserId } } as never);
    const model = new Proxy(tb.db.h5PContent, {
      get: (target, key) => (key === 'findMany' ? findMany : Reflect.get(target, key)),
    });
    ownDb = new Proxy(tb.db, {
      get: (target, key) => (key === 'h5PContent' ? model : Reflect.get(target, key)),
    });
  });
  afterAll(async () => {
    await removeTestBucket(s3, bucket);
    await redis.quit();
    await tb.close();
  });

  it('[H5P-006] a restore by a stranger or a co-author is refused before the write lock is taken', async () => {
    // Arrange
    const coAuthor = await tb.principal('author');
    const stranger = await tb.principal('author');
    const id = await archived(new Date(), { coAuthors: [coAuthor.principal.userId] });
    const lock = new InProcessContentWriteLock();
    const hold = vi.spyOn(lock, 'hold');
    const archiver = new ContentArchiver({ db: tb.db, clock: () => new Date(), writeLock: lock });
    const as = (who: TestPrincipal) => ({ userId: who.principal.userId, admin: false });
    // Act
    const byStranger = await archiver.restore(id, as(stranger)).catch((error: unknown) => error);
    const byCoAuthor = await archiver.restore(id, as(coAuthor)).catch((error: unknown) => error);
    const unknown = await archiver
      .restore(crypto.randomUUID(), as(stranger))
      .catch((error: unknown) => error);
    const held = hold.mock.calls.length;
    await archiver.restore(id, as(owner));
    // Assert
    expect(byStranger).toMatchObject({ status: 404, errorCode: 'hvl:activity-unavailable' });
    expect(byCoAuthor).toMatchObject({ status: 403, errorCode: 'hvl:owner-only' });
    expect(unknown).toMatchObject({ status: 404, errorCode: 'hvl:activity-unavailable' });
    expect(held).toBe(0);
    expect(hold).toHaveBeenCalledTimes(1);
  });

  it('[H5P-006] under the lock a restore reads the activity again: one handed over meanwhile is refused', async () => {
    // Arrange
    const other = await tb.principal('author');
    const id = await archived(new Date());
    const inner = new InProcessContentWriteLock();
    const handingOver: InProcessContentWriteLock['hold'] = async (contentId, work) => {
      await tb.db.h5PContent.update({ where: { id }, data: { ownerUserId: other.principal.userId } });
      return inner.hold(contentId, work);
    };
    const archiver = new ContentArchiver({
      db: tb.db,
      clock: () => new Date(),
      writeLock: { hold: handingOver },
    });
    // Act
    const refused = await archiver
      .restore(id, { userId: owner.principal.userId, admin: false })
      .catch((error: unknown) => error);
    // Assert
    expect(refused).toMatchObject({ status: 404, errorCode: 'hvl:activity-unavailable' });
    expect((await tb.db.h5PContent.findUnique({ where: { id } }))?.archivedAt).not.toBeNull();
  });

  it('[PROD-016] a removal that fails is logged with the activity’s ID and the error, at error level', async () => {
    // Arrange
    const failing = await archived(LONG_AGO);
    const { logger, lines } = capturedLogger();
    const deleter = new ContentDeleter({ db: tb.db, writeLock: new InProcessContentWriteLock() });
    const remove = () => Promise.reject(new Error('the storage is down'));
    // Act
    const counts = await removeExpiredArchives({ db: ownDb, deleter, remove, logger }, NOW);
    // Assert
    expect(counts).toEqual({ removed: 0, failed: 1 });
    expect(logged(lines)).toEqual([
      expect.objectContaining({
        level: 'error',
        job: 'archived-content-removal',
        contentId: failing,
        err: expect.objectContaining({ message: 'the storage is down' }),
      }),
    ]);
    expect(lines.join('')).not.toContain(owner.principal.userId);
    await tb.db.h5PContent.delete({ where: { id: failing } });
  });

  it('[DATA-007] a removal whose audit row cannot be written is logged and counts as removed', async () => {
    // Arrange
    const id = await archived(LONG_AGO);
    const { logger, lines } = capturedLogger();
    const create = () => Promise.reject(new Error('the audit table is locked'));
    const db = { h5PContent: tb.db.h5PContent, auditEvent: { create } } as never;
    const deleter = new ContentDeleter({ db, writeLock: new InProcessContentWriteLock(), logger });
    const remove = () => tb.db.h5PContent.delete({ where: { id } }).then(() => undefined);
    // Act
    const counts = await removeExpiredArchives({ db: ownDb, deleter, remove, logger }, NOW);
    // Assert
    expect(counts).toEqual({ removed: 1, failed: 0 });
    expect(await exists(id)).toBe(false);
    expect(logged(lines)).toEqual([
      expect.objectContaining({
        level: 'error',
        contentId: id,
        msg: 'archived activity removed, but its content.delete audit row was not written',
        err: expect.objectContaining({ message: 'the audit table is locked' }),
      }),
    ]);
  });

  it('[PROD-016] the job as the server wires it removes the files, then the row, holding the Redis lock', async () => {
    // Arrange
    await redis.del(ARCHIVE_REMOVAL_LEASE_KEY);
    const files = new S3ContentFileStore(s3, bucket, 1024);
    const storage = new PrismaContentStorage(tb.db, files);
    const id = await archived(LONG_AGO);
    await storage.addFile(id, 'images/a.txt', Readable.from([Buffer.from('a')]));
    const stored = async () => (await s3.send(new ListObjectsV2Command({ Bucket: bucket }))).KeyCount ?? 0;
    const before = await stored();
    const seen: { rowAtFileDelete?: boolean; lockAtDelete?: string | null } = {};
    const deleteAll = files.deleteAll.bind(files);
    vi.spyOn(files, 'deleteAll').mockImplementation(async (contentId) => {
      seen.rowAtFileDelete = await exists(contentId);
      seen.lockAtDelete = await redis.get(writeLockKey(contentId));
      await deleteAll(contentId);
    });
    const { logger, lines } = capturedLogger();
    const job = serverArchiveRemovalJob({ db: ownDb, redis, logger, storage });
    // Act
    const outcome = await job.runOnce(NOW);
    // Assert
    expect([outcome, before]).toEqual(['ran', 1]);
    expect(seen.rowAtFileDelete).toBe(true);
    expect(seen.lockAtDelete).toEqual(expect.any(String));
    expect(await exists(id)).toBe(false);
    expect(await stored()).toBe(0);
    expect(await redis.get(writeLockKey(id))).toBeNull();
    expect(lines.join('')).toMatch(/"removed":1,"failed":0/);
    const audit = await tb.db.auditEvent.findFirst({ where: { targetId: id, action: 'content.delete' } });
    expect(audit?.actorUserId).toBeNull();
    await redis.del(ARCHIVE_REMOVAL_LEASE_KEY);
  });
});
