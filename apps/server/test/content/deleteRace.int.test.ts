/**
 * Integration tests for a delete and saves of the same activity at the same time. A delete archives the activity
 * (D-181) under its write lock (D-074): an archive asked for during a save waits for it, a save asked for during an
 * archive waits and is refused, and the audit log names who archived it. Only the owner or an admin may delete.
 *
 * Spec: H5P-006, PROD-016, PROD-007, DATA-007
 */
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { contentRouteGuards } from '../../src/content/contentRouteGuards.js';
import { RedisContentWriteLock, type ContentWriteLock } from '../../src/content/ContentWriteLock.js';
import type { HvlH5PEditor } from '../../src/h5p/HvlH5PEditor.js';
import { connectRedis, type Redis } from '../../src/infra/redisClient.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { refusedTakes, type WatchedRedis } from '../support/lockWaits.js';
import { pausePoint, pausing, type PausePoint } from '../support/pausePoints.js';
import { describeWithServices, serviceEnv } from '../support/services.js';

describeWithServices('[H5P-006] a delete, which archives, and saves of one activity at the same time', () => {
  let tb: HttpTestbed;
  let redis: Redis;
  let watched: WatchedRedis<Redis>;
  let app: Express;
  let owner: TestActor;
  let coAuthor: TestActor;
  const pause: { save?: PausePoint; locked?: PausePoint } = {};

  const save = (as: TestActor, id: string, question: string) =>
    request(app)
      .put(`/h5p/content/${id}`)
      .set(...as.header)
      .send({
        library: 'H5P.MultiChoice 1.16',
        params: { params: { question, answers: ['Ja'] }, metadata: { title: 'Q', license: 'U' } },
      })
      .then((res) => res);
  const remove = (as: TestActor, id: string) =>
    request(app)
      .delete(`/h5p/content/${id}`)
      .set(...as.header)
      .then((res) => res);
  const stored = (id: string) => tb.db.h5PContent.findUnique({ where: { id } });
  const archives = (id: string) =>
    tb.db.auditEvent.findMany({ where: { action: 'content.archive', targetId: id } });
  /** An activity of `owner` that `coAuthor` may edit. */
  const sharedActivity = async (): Promise<string> => {
    const id = await tb.activity(owner);
    await tb.db.contentCollaborator.create({ data: { contentId: id, userId: coAuthor.actor.accountId } });
    return id;
  };
  /** The real lock; the holder that finds `pause.locked` set waits there, inside the lock, until it is released. */
  const pausingInside = (lock: ContentWriteLock): ContentWriteLock => ({
    hold: (contentId, work) =>
      lock.hold(contentId, async (lease) => {
        await (pause.locked?.wait() ?? Promise.resolve());
        return work(lease);
      }),
  });

  beforeAll(async () => {
    tb = await openHttpTestbed();
    redis = await connectRedis(serviceEnv().REDIS_URL);
    // WHY: the lock runs on a watched client, so a test lets the first operation go only once the second waits.
    watched = refusedTakes(redis);
    owner = await tb.actor('author');
    coAuthor = await tb.actor('author');
    const publishing = {
      db: tb.db,
      validator: () => [],
      clock: () => new Date(),
      writeLock: pausingInside(new RedisContentWriteLock(watched.redis)),
    };
    // WHY: the editor's save waits here while the test sends the delete.
    const editor = pausing(
      tb.runtime.editor,
      'saveOrUpdateContent',
      () => pause.save?.wait() ?? Promise.resolve(),
    );
    app = tb.appWith({
      editor: editor as HvlH5PEditor,
      ...contentRouteGuards(publishing, tb.runtime.editor),
    });
  }, 60_000);
  afterAll(async () => {
    await redis.quit();
    await tb.close();
  });

  it('[H5P-006] an archive asked for during a save waits for it, and the audit log names who archived', async () => {
    // Arrange
    const id = await sharedActivity();
    pause.save = pausePoint();
    // Act
    const saving = save(coAuthor, id, 'Ny tekst');
    await pause.save.hasReached;
    const deleting = remove(owner, id);
    await watched.refused(id);
    const during = await stored(id);
    pause.save.release();
    const [saved, deleted] = await Promise.all([saving, deleting]);
    pause.save = undefined;
    // Assert
    expect(during?.archivedAt).toBeNull();
    expect([saved.status, deleted.status]).toEqual([200, 204]);
    expect(JSON.stringify((await stored(id))?.params)).toContain('Ny tekst');
    expect((await stored(id))?.archivedAt).toBeInstanceOf(Date);
    expect(await archives(id)).toMatchObject([
      {
        actorUserId: owner.actor.accountId,
        targetType: 'H5PContent',
        details: { ownerUserId: owner.actor.accountId, status: 'draft' },
      },
    ]);
  });

  it('[H5P-006] a save asked for during an archive waits for it, is refused and changes nothing', async () => {
    // Arrange
    const id = await sharedActivity();
    const before = await stored(id);
    pause.locked = pausePoint();
    // Act
    const deleting = remove(owner, id);
    await pause.locked.hasReached;
    const saving = save(coAuthor, id, 'Ny tekst');
    await watched.refused(id);
    pause.locked.release();
    const [deleted, saved] = await Promise.all([deleting, saving]);
    pause.locked = undefined;
    // Assert
    expect(deleted.status).toBe(204);
    expect([403, 404]).toContain(saved.status);
    expect((await stored(id))?.params).toEqual(before?.params);
    expect((await stored(id))?.archivedAt).toBeInstanceOf(Date);
  });

  it('[PROD-007] many saves and one archive at once leave it archived once, and never with a new owner', async () => {
    // Arrange
    const id = await sharedActivity();
    const saves = (label: string) => Array.from({ length: 8 }, (_, n) => save(coAuthor, id, `${label} ${n}`));
    // Act
    const answers = await Promise.all([...saves('Før'), remove(owner, id), ...saves('Etter')]);
    // Assert
    expect(
      answers.map((answer) => answer.status).filter((status) => ![200, 204, 403, 404].includes(status)),
    ).toEqual([]);
    expect(answers[8]?.status).toBe(204);
    expect(await stored(id)).toMatchObject({
      ownerUserId: owner.actor.accountId,
      archivedAt: expect.any(Date),
    });
    expect(await archives(id)).toHaveLength(1);
    expect(await tb.db.h5PContent.count({ where: { ownerUserId: coAuthor.actor.accountId } })).toBe(0);
  });

  it('[DATA-007] a delete by a co-author or a stranger is refused, changes nothing and is not recorded', async () => {
    // Arrange
    const id = await sharedActivity();
    const stranger = await tb.actor('author');
    // Act
    const refused = [await remove(coAuthor, id), await remove(stranger, id)];
    // Assert
    expect(refused.map((answer) => answer.status)).toEqual([403, 403]);
    expect(await stored(id)).toMatchObject({ ownerUserId: owner.actor.accountId, archivedAt: null });
    expect(await archives(id)).toEqual([]);
  });
});
