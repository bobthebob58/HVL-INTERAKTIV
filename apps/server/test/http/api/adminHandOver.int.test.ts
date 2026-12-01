/**
 * Integration tests for the admin page's hand-over (D-182): an admin finds staff with the admin people search, and a
 * hand-over moves an activity to findable HVL staff with its audit event, so the previous owner loses it, a co-author
 * who becomes owner stops being one, other co-authors stay and the bank listing ends; anyone else, or a new owner who
 * is not findable staff, is refused and nothing changes.
 *
 * Spec: PROD-017, DATA-007, H5P-006
 */
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
import type { Principal } from '../../../src/auth/Principal.js';
import { openApiTestbed, type TestPrincipal } from '../../support/apiTestbed.js';
import { requestAs } from '../../support/requestAs.js';
import { describeWithServices } from '../../support/services.js';

describeWithServices('[PROD-017] the admin page’s hand-over', () => {
  const tb = openApiTestbed();
  const tag = randomUUID().slice(0, 8);
  let admin: TestPrincipal;
  let adminOnly: TestPrincipal;
  let owner: TestPrincipal;
  let colleague: TestPrincipal;
  let coAuthor: TestPrincipal;
  let learner: TestPrincipal;

  /** A staff principal with a display name, findable as a co-author is (D-090); a learner holds no name (DATA-002). */
  const named = async (
    role: Principal['roles'][number],
    name: string,
    overrides: Partial<Principal> = {},
  ) => {
    const who = await tb.principal(role, overrides);
    if (role === 'learner') return who;
    await tb.db.user.update({
      where: { id: who.principal.userId },
      data: { displayName: name, coAuthorSearchableAt: new Date() },
    });
    return who;
  };
  const handOver = (who: TestPrincipal, id: string, userId: unknown) =>
    requestAs(tb.app, who, 'post', `/api/admin/content/${id}/owner`).send({ userId });
  const audited = (id: string, action: string) =>
    tb.db.auditEvent.findMany({
      where: { targetId: id, action },
      select: { actorUserId: true, details: true },
    });

  beforeAll(async () => {
    admin = await named('admin', `Ada Admin ${tag}`);
    adminOnly = await named('admin', `Berit Berre ${tag}`, { roles: ['learner', 'admin'] });
    owner = await named('author', `Eva Eigar ${tag}`);
    colleague = await named('author', `Kari Kollega ${tag}`);
    coAuthor = await named('author', `Ola Medforfattar ${tag}`);
    learner = await named('learner', `Lise Lærande ${tag}`);
  });
  afterAll(() => tb.close());

  it('[PROD-017] a hand-over gives the activity to the new owner, takes it from the previous one and ends the bank listing', async () => {
    // Arrange
    const id = await tb.content(owner.principal.userId, {
      status: 'published',
      visibility: 'organisation',
      coAuthors: [colleague.principal.userId, coAuthor.principal.userId],
    });
    await tb.db.h5PContent.update({ where: { id }, data: { bankListedAt: new Date() } });
    const { updatedAt } = await tb.db.h5PContent.findUniqueOrThrow({ where: { id } });
    // Act
    const res = await handOver(admin, id, colleague.principal.userId);
    const previous = await requestAs(tb.app, owner, 'get', `/api/content/${id}`);
    const previousList = await requestAs(tb.app, owner, 'get', '/api/content');
    const now = await requestAs(tb.app, colleague, 'get', `/api/content/${id}`);
    // Assert
    expect([res.status, res.body]).toEqual([200, { ownerName: `Kari Kollega ${tag}` }]);
    expect(
      await tb.db.h5PContent.findUnique({
        where: { id },
        select: { ownerUserId: true, bankListedAt: true, updatedAt: true },
      }),
    ).toEqual({ ownerUserId: colleague.principal.userId, bankListedAt: null, updatedAt });
    const coAuthors = await tb.db.contentCollaborator.findMany({
      where: { contentId: id },
      select: { userId: true },
    });
    expect(coAuthors).toEqual([{ userId: coAuthor.principal.userId }]);
    expect([previous.body.mayEdit, previous.body.role]).toEqual([false, null]);
    expect(previousList.body.items.map((item: { id: string }) => item.id)).not.toContain(id);
    expect([now.body.role, now.body.mayEdit]).toEqual(['owner', true]);
    expect(await audited(id, 'content.owner.change')).toEqual([
      {
        actorUserId: admin.principal.userId,
        details: { from: owner.principal.userId, to: colleague.principal.userId },
      },
    ]);
    expect(await audited(id, 'content.bank.unlist')).toMatchObject([{ details: { cause: 'handover' } }]);
  });

  it('[PROD-017] a private activity handed over is gone for its previous owner; an archived one stays archived', async () => {
    // Arrange
    const id = await tb.content(owner.principal.userId);
    const archivedId = await tb.content(owner.principal.userId);
    await tb.db.h5PContent.update({ where: { id: archivedId }, data: { archivedAt: new Date() } });
    // Act
    await handOver(admin, id, colleague.principal.userId);
    const archivedAnswer = await handOver(admin, archivedId, colleague.principal.userId);
    const theirs = (await requestAs(tb.app, colleague, 'get', '/api/archived-content')).body.items;
    // Assert
    expect((await requestAs(tb.app, owner, 'get', `/api/content/${id}`)).status).toBe(404);
    expect(archivedAnswer.status).toBe(200);
    expect(theirs.map((item: { id: string }) => item.id)).toContain(archivedId);
  });

  it('[PROD-017] a hand-over to someone who is not findable staff, or to the owner in any spelling, is 400, and changes nothing', async () => {
    // Arrange
    const id = await tb.content(owner.principal.userId);
    const unfindable = await named('author', `Gamal Tilsett ${tag}`);
    await tb.db.user.update({
      where: { id: unfindable.principal.userId },
      data: { coAuthorSearchableAt: null },
    });
    // Act
    const targets = [
      learner.principal.userId,
      unfindable.principal.userId,
      owner.principal.userId,
      owner.principal.userId.toUpperCase(),
      randomUUID(),
    ];
    const answers = await Promise.all(targets.map((userId) => handOver(admin, id, userId)));
    const malformed = await handOver(admin, id, 'ikkje-ein-id');
    // Assert
    expect(answers.map((answer) => [answer.status, answer.body.errorCode])).toEqual(
      targets.map(() => [400, 'hvl:owner-not-eligible']),
    );
    expect(malformed.status).toBe(400);
    expect((await tb.db.h5PContent.findUnique({ where: { id } }))?.ownerUserId).toBe(owner.principal.userId);
    expect(await audited(id, 'content.owner.change')).toEqual([]);
  });

  it('[PROD-017] only an admin hands over: the owner and a learner are 403; an unknown activity is 404', async () => {
    // Arrange
    const id = await tb.content(owner.principal.userId);
    // Act
    const byOwner = await handOver(owner, id, colleague.principal.userId);
    const byLearner = await handOver(learner, id, colleague.principal.userId);
    const unknown = await handOver(admin, randomUUID(), colleague.principal.userId);
    // Assert
    expect([byOwner.status, byLearner.status, unknown.status]).toEqual([403, 403, 404]);
    expect((await tb.db.h5PContent.findUnique({ where: { id } }))?.ownerUserId).toBe(owner.principal.userId);
  });

  it('[PROD-017] an admin who is not an author finds colleagues with the admin people search; an author may not use it', async () => {
    // Act
    const found = await requestAs(
      tb.app,
      adminOnly,
      'get',
      `/api/admin/people?q=${encodeURIComponent(`Kari Kollega ${tag}`)}`,
    );
    const byAuthor = await requestAs(
      tb.app,
      owner,
      'get',
      `/api/admin/people?q=${encodeURIComponent('Kari')}`,
    );
    // Assert
    expect(found.status).toBe(200);
    expect(found.body.people).toEqual([
      { userId: colleague.principal.userId, displayName: `Kari Kollega ${tag}` },
    ]);
    expect(byAuthor.status).toBe(403);
  });
});
