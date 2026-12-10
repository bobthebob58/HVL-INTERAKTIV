/**
 * Integration tests that a hand-over holds the activity's write lock (D-182, D-074, D-179): one asked for while a save
 * holds the lock waits for it, and one whose lease was taken by another holder before it writes is 409
 * `hvl:content-changed` and changes nothing.
 *
 * Spec: PROD-017, PROD-003
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { ContentHandOver } from '../../src/admin/ContentHandOver.js';
import {
  RedisContentWriteLock,
  writeLockKey,
  type ContentWriteLock,
} from '../../src/content/ContentWriteLock.js';
import { isAuthError } from '../../src/http/authErrors.js';
import { connectRedis, type Redis } from '../../src/infra/redisClient.js';
import { openApiTestbed, type TestPrincipal } from '../support/apiTestbed.js';
import { refusedTakes, type WatchedRedis } from '../support/lockWaits.js';
import { pausePoint } from '../support/pausePoints.js';
import { describeWithServices, serviceEnv } from '../support/services.js';

describeWithServices('[PROD-017] a hand-over and the activity’s write lock', () => {
  const tb = openApiTestbed();
  let redis: Redis;
  let watched: WatchedRedis<Redis>;
  let lock: ContentWriteLock;
  let admin: TestPrincipal;
  let owner: TestPrincipal;
  let colleague: TestPrincipal;
  const ids: string[] = [];

  const handOver = (writeLock: ContentWriteLock) =>
    new ContentHandOver({ db: tb.db, clock: () => new Date(), writeLock });
  const ownerOf = async (id: string) => (await tb.db.h5PContent.findUnique({ where: { id } }))?.ownerUserId;

  beforeAll(async () => {
    redis = await connectRedis(serviceEnv().REDIS_URL);
    // WHY: the lock runs on a watched client, so the test lets the save go only once the hand-over waits.
    watched = refusedTakes(redis);
    lock = new RedisContentWriteLock(watched.redis);
    admin = await tb.principal('admin');
    owner = await tb.principal('author');
    colleague = await tb.principal('author');
    await tb.db.user.update({
      where: { id: colleague.principal.userId },
      data: { displayName: 'Kari', coAuthorSearchableAt: new Date() },
    });
  });
  afterAll(async () => {
    if (ids.length > 0) await redis.del(ids.map(writeLockKey));
    await redis.quit();
    await tb.close();
  });

  it('[PROD-017] a hand-over asked for while a save holds the lock waits for it', async () => {
    // Arrange
    const id = await tb.content(owner.principal.userId);
    ids.push(id);
    const saving = pausePoint();
    const save = lock.hold(id, () => saving.wait());
    await saving.hasReached;
    // Act
    const handing = handOver(lock).handOver(id, colleague.principal.userId, admin.principal.userId);
    await watched.refused(id);
    const during = await ownerOf(id);
    saving.release();
    await Promise.all([save, handing]);
    // Assert
    expect([during, await ownerOf(id)]).toEqual([owner.principal.userId, colleague.principal.userId]);
  });

  it('[PROD-017] a hand-over whose lease was lost is 409 hvl:content-changed and changes nothing', async () => {
    // Arrange
    const id = await tb.content(owner.principal.userId);
    ids.push(id);
    const takenOver: ContentWriteLock = {
      hold: (contentId, work) =>
        lock.hold(contentId, async (lease) => {
          await redis.set(writeLockKey(contentId), 'another holder', { PX: 5000 });
          return work(lease);
        }),
    };
    // Act
    const refused = await handOver(takenOver)
      .handOver(id, colleague.principal.userId, admin.principal.userId)
      .catch((error: unknown) => error);
    // Assert
    expect(isAuthError(refused, 'hvl:content-changed')).toBe(true);
    expect(await ownerOf(id)).toBe(owner.principal.userId);
    expect(await tb.db.auditEvent.count({ where: { targetId: id, action: 'content.owner.change' } })).toBe(0);
  });
});
