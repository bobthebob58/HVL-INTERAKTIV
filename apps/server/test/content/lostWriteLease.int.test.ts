/**
 * Integration tests for a save, a publish and a delete (which archives, D-181) whose write lease is lost before they
 * change the activity (D-179): the real Redis lock, with another holder taking the key as each one's work starts.
 * Each is 409 `hvl:content-changed`, and the activity stays as it was.
 *
 * Spec: PROD-003, H5P-006
 */
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { ContentPublisher, type Publisher } from '../../src/content/ContentPublisher.js';
import {
  RedisContentWriteLock,
  writeLockKey,
  type ContentWriteLock,
} from '../../src/content/ContentWriteLock.js';
import { contentRouteGuards } from '../../src/content/contentRouteGuards.js';
import type { PublishingDeps } from '../../src/content/publishingDeps.js';
import { isAuthError } from '../../src/http/authErrors.js';
import { connectRedis, type Redis } from '../../src/infra/redisClient.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { describeWithServices, serviceEnv } from '../support/services.js';

describeWithServices('[PROD-003] a save, a publish and a delete whose write lease was lost', () => {
  let tb: HttpTestbed;
  let redis: Redis;
  let author: TestActor;
  let deps: PublishingDeps;
  let app: Express;
  const ids: string[] = [];

  /** The real lock, but another holder takes the key as each work starts, so the lease is lost before it writes. */
  const takenOver = (lock: ContentWriteLock): ContentWriteLock => ({
    hold: (contentId, work) =>
      lock.hold(contentId, async (lease) => {
        ids.push(contentId);
        await redis.set(writeLockKey(contentId), 'another holder', { PX: 5000 });
        return work(lease);
      }),
  });
  const stored = (id: string) => tb.db.h5PContent.findUnique({ where: { id } });
  const audited = (id: string, action: string) =>
    tb.db.auditEvent.findMany({ where: { action, targetId: id } });

  beforeAll(async () => {
    tb = await openHttpTestbed();
    redis = await connectRedis(serviceEnv().REDIS_URL);
    author = await tb.actor('author');
    deps = {
      db: tb.db,
      validator: () => [],
      clock: () => new Date(),
      writeLock: takenOver(new RedisContentWriteLock(redis)),
    };
    app = tb.appWith(contentRouteGuards(deps, tb.runtime.editor));
  }, 60_000);
  afterAll(async () => {
    if (ids.length > 0) await redis.del(ids.map(writeLockKey));
    await redis.quit();
    await tb.close();
  });

  it('[PROD-003] a save is 409 hvl:content-changed and stores nothing', async () => {
    // Arrange
    const id = await tb.activity(author);
    const before = await stored(id);
    // Act
    const saved = await request(app)
      .put(`/h5p/content/${id}`)
      .set(...author.header)
      .send({
        library: 'H5P.MultiChoice 1.16',
        params: { params: { question: 'Ny tekst', answers: ['Ja'] }, metadata: { title: 'Q', license: 'U' } },
      });
    // Assert
    expect([saved.status, saved.body.errorCode]).toEqual([409, 'hvl:content-changed']);
    expect(await stored(id)).toMatchObject({ params: { question: 'Kva?' }, updatedAt: before?.updatedAt });
  });

  it('[PROD-003] a publish is 409 hvl:content-changed, and the activity stays a draft with no audit event', async () => {
    // Arrange
    const id = await tb.activity(author);
    const checked = (await stored(id))?.updatedAt.toISOString() ?? '';
    const by: Publisher = { userId: author.actor.accountId, mode: 'portal', locale: 'nn' };
    // Act
    const published = await new ContentPublisher(deps)
      .publish(id, by, { updatedAt: checked, acknowledgements: [] })
      .catch((error: unknown) => error);
    // Assert
    expect(isAuthError(published, 'hvl:content-changed')).toBe(true);
    expect(await stored(id)).toMatchObject({ status: 'draft', publishedAt: null });
    expect(await audited(id, 'content.publish')).toEqual([]);
  });

  it('[H5P-006] a delete, which archives, is 409 hvl:content-changed, and the activity stays live with no event', async () => {
    // Arrange
    const id = await tb.activity(author);
    // Act
    const deleted = await request(app)
      .delete(`/h5p/content/${id}`)
      .set(...author.header);
    // Assert
    expect([deleted.status, deleted.body.errorCode]).toEqual([409, 'hvl:content-changed']);
    expect(await stored(id)).toMatchObject({ id, ownerUserId: author.actor.accountId, archivedAt: null });
    expect(await audited(id, 'content.archive')).toEqual([]);
  });
});
