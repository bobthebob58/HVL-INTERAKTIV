/**
 * Integration tests for archiving and restoring an activity (D-181): the owner or an admin archives and restores it,
 * a co-author and a learner may not; an archived activity leaves the author's list and its own page and comes back
 * exactly as it was; the owner's archived list names the date each will be removed; the archive's question names how
 * many Canvas courses the activity is placed in; and each change writes its audit event with IDs and fixed words only.
 *
 * Spec: PROD-016, H5P-006, DATA-007
 */
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { openApiTestbed, type TestPrincipal } from '../../support/apiTestbed.js';
import { requestAs } from '../../support/requestAs.js';
import { describeWithServices } from '../../support/services.js';

const DAY_MS = 86_400_000;

describeWithServices('[PROD-016] archiving and restoring an activity', () => {
  const tb = openApiTestbed();
  let owner: TestPrincipal;
  let coAuthor: TestPrincipal;
  let admin: TestPrincipal;
  let learner: TestPrincipal;
  const platformIds: string[] = [];

  const archive = (id: string, who: TestPrincipal) =>
    requestAs(tb.app, who, 'post', `/api/content/${id}/archive`);
  const restore = (id: string, who: TestPrincipal) =>
    requestAs(tb.app, who, 'post', `/api/content/${id}/restore`);
  const listed = async (who: TestPrincipal): Promise<string[]> =>
    (await requestAs(tb.app, who, 'get', '/api/content')).body.items.map((item: { id: string }) => item.id);
  const archived = async (who: TestPrincipal) =>
    (await requestAs(tb.app, who, 'get', '/api/archived-content')).body;
  const detail = (id: string, who: TestPrincipal) => requestAs(tb.app, who, 'get', `/api/content/${id}`);
  const events = (id: string) =>
    tb.db.auditEvent.findMany({
      where: { targetId: id },
      orderBy: { at: 'asc' },
      select: { action: true, actorUserId: true, details: true },
    });

  /** A Canvas placement of the activity in one more course of a new platform. */
  const placeInCanvas = async (contentId: string, contextId: string) => {
    const url = `https://canvas-${randomUUID()}.test`;
    const platform = await tb.db.ltiPlatform.create({
      data: {
        url,
        clientId: 'c',
        name: 'Canvas',
        authenticationEndpoint: `${url}/auth`,
        accessTokenEndpoint: `${url}/token`,
        idTokenValidationMethod: 'JWK_SET',
        idTokenValidationKey: `${url}/jwks`,
        publicKey: 'p',
        privateKeyEncrypted: Buffer.from([1]),
      },
    });
    platformIds.push(platform.id);
    await tb.db.ltiPlacement.create({
      data: { platformId: platform.id, contextId, resourceLinkId: randomUUID(), contentId },
    });
  };

  beforeAll(async () => {
    owner = await tb.principal('author');
    coAuthor = await tb.principal('author');
    admin = await tb.principal('admin');
    learner = await tb.principal('learner');
  });
  afterAll(async () => {
    await tb.db.ltiPlatform.deleteMany({ where: { id: { in: platformIds } } });
    await tb.close();
  });

  it('[PROD-016] the owner archives: it leaves their list and its page, and a restore brings it back as it was', async () => {
    // Arrange
    const id = await tb.content(owner.principal.userId, {
      status: 'published',
      visibility: 'organisation',
      coAuthors: [coAuthor.principal.userId],
    });
    await tb.db.h5PContent.update({ where: { id }, data: { bankListedAt: new Date() } });
    const row = () => tb.db.h5PContent.findUniqueOrThrow({ where: { id }, include: { collaborators: true } });
    const before = await row();
    // Act
    const archivedAnswer = await archive(id, owner);
    const whileArchived = { list: await listed(owner), page: (await detail(id, owner)).status };
    const restoredAnswer = await restore(id, owner);
    const restoredPage = await detail(id, owner);
    // Assert
    expect([archivedAnswer.status, restoredAnswer.status]).toEqual([204, 204]);
    expect(whileArchived.list).not.toContain(id);
    expect(whileArchived.page).toBe(404);
    expect(await listed(owner)).toContain(id);
    expect(restoredPage.body).toMatchObject({ id, status: 'published', visibility: 'organisation' });
    expect(await row()).toEqual(before);
  });

  it('[PROD-016] the owner’s archived list names each archived activity and the date it will be removed', async () => {
    // Arrange
    const id = await tb.content(owner.principal.userId, { title: 'Gamal quiz' });
    const before = Date.now();
    // Act
    await archive(id, owner);
    const { items } = await archived(owner);
    // Assert
    const item = items.find((i: { id: string }) => i.id === id);
    expect(item).toMatchObject({ id, title: 'Gamal quiz' });
    const removal = Date.parse(item.removeAfter) - Date.parse(item.archivedAt);
    expect(removal).toBe(30 * DAY_MS);
    expect(Date.parse(item.archivedAt)).toBeGreaterThanOrEqual(before - 1000);
    expect((await archived(coAuthor)).items.map((i: { id: string }) => i.id)).not.toContain(id);
  });

  it('[H5P-006] a co-author and a learner may not archive or restore; an admin may do both to anyone’s', async () => {
    // Arrange
    const id = await tb.content(owner.principal.userId, { coAuthors: [coAuthor.principal.userId] });
    // Act
    const byCoAuthor = await archive(id, coAuthor);
    const byLearner = await archive(id, learner);
    const stillListed = await listed(coAuthor);
    const byAdmin = await archive(id, admin);
    const restoreByCoAuthor = await restore(id, coAuthor);
    const restoreByAdmin = await restore(id, admin);
    // Assert
    expect([byCoAuthor.status, byLearner.status]).toEqual([403, 403]);
    expect(stillListed).toContain(id);
    expect([byAdmin.status, restoreByCoAuthor.status, restoreByAdmin.status]).toEqual([204, 403, 204]);
    expect(await listed(owner)).toContain(id);
  });

  it('[PROD-016] the archive’s question counts the Canvas courses, for the owner only', async () => {
    // Arrange
    const id = await tb.content(owner.principal.userId, {
      status: 'published',
      coAuthors: [coAuthor.principal.userId],
    });
    await placeInCanvas(id, 'emne-a');
    await placeInCanvas(id, 'emne-b');
    const unplaced = await tb.content(owner.principal.userId);
    // Act
    const placed = await requestAs(tb.app, owner, 'get', `/api/content/${id}/canvas-courses`);
    const none = await requestAs(tb.app, owner, 'get', `/api/content/${unplaced}/canvas-courses`);
    const byCoAuthor = await requestAs(tb.app, coAuthor, 'get', `/api/content/${id}/canvas-courses`);
    const byLearner = await requestAs(tb.app, learner, 'get', `/api/content/${unplaced}/canvas-courses`);
    const byStranger = await requestAs(
      tb.app,
      await tb.principal('author'),
      'get',
      `/api/content/${id}/canvas-courses`,
    );
    // Assert
    expect([placed.status, placed.body]).toEqual([200, { count: 2 }]);
    expect(none.body).toEqual({ count: 0 });
    expect([byCoAuthor.status, byCoAuthor.body.errorCode]).toEqual([403, 'hvl:owner-only']);
    expect([byLearner.status, byStranger.status]).toEqual([403, 404]);
  });

  it('[DATA-007] archiving and restoring write content.archive and content.restore with IDs and fixed words only', async () => {
    // Arrange
    const id = await tb.content(owner.principal.userId, { status: 'published' });
    // Act
    await archive(id, owner);
    await restore(id, admin);
    // Assert
    const details = { ownerUserId: owner.principal.userId, status: 'published' };
    expect(await events(id)).toEqual([
      { action: 'content.archive', actorUserId: owner.principal.userId, details },
      { action: 'content.restore', actorUserId: admin.principal.userId, details },
    ]);
  });

  it('[PROD-016] archiving an archived activity and restoring a live one are refused as unknown', async () => {
    // Arrange
    const id = await tb.content(owner.principal.userId);
    await archive(id, owner);
    const live = await tb.content(owner.principal.userId);
    // Act
    const again = await archive(id, owner);
    const restoreLive = await restore(live, owner);
    // Assert
    expect([again.status, restoreLive.status]).toEqual([404, 404]);
  });

  it('[PROD-016] past its 30 days an archived activity is left off the list and cannot be restored', async () => {
    // Arrange: one archived 30 days and a minute ago, as if the removal job had not yet reached it
    const id = await tb.content(owner.principal.userId);
    const past = new Date(Date.now() - 30 * DAY_MS - 60_000);
    await tb.db.h5PContent.update({ where: { id }, data: { archivedAt: past } });
    // Act
    const asked = await restore(id, admin);
    const { items } = await archived(owner);
    // Assert
    expect(asked.status).toBe(404);
    expect(items.map((i: { id: string }) => i.id)).not.toContain(id);
    expect((await tb.db.h5PContent.findUnique({ where: { id } }))?.archivedAt).toEqual(past);
  });
});
