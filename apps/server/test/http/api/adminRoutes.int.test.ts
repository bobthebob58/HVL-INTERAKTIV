/**
 * Integration tests for the admin page's list (D-182): only an admin signed in on the portal reads the list of every
 * activity, with its owner's name, state and last change, 50 at a time and searchable by title or owner's name.
 *
 * Spec: PROD-017, H5P-006
 */
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
import type { Principal } from '../../../src/auth/Principal.js';
import { openApiTestbed, type TestPrincipal } from '../../support/apiTestbed.js';
import { requestAs } from '../../support/requestAs.js';
import { describeWithServices } from '../../support/services.js';

describeWithServices('[PROD-017] the admin page’s list', () => {
  const tb = openApiTestbed();
  const tag = randomUUID().slice(0, 8);
  let admin: TestPrincipal;
  let adminOnly: TestPrincipal;
  let owner: TestPrincipal;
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
  const list = (who: TestPrincipal, query = '') =>
    requestAs(tb.app, who, 'get', `/api/admin/content${query}`);

  beforeAll(async () => {
    admin = await named('admin', `Ada Admin ${tag}`);
    adminOnly = await named('admin', `Berit Berre ${tag}`, { roles: ['learner', 'admin'] });
    owner = await named('author', `Eva Eigar ${tag}`);
    learner = await named('learner', `Lise Lærande ${tag}`);
  });
  afterAll(() => tb.close());

  it('[PROD-017] only an admin on the portal reads the list: an author and a learner are 403, an LTI caller 401', async () => {
    // Arrange
    const ltiAdmin = await tb.principal('admin', { mode: 'lti' });
    // Act
    const answers = await Promise.all([owner, learner, ltiAdmin, admin, adminOnly].map((who) => list(who)));
    // Assert
    expect(answers.map((answer) => answer.status)).toEqual([403, 403, 401, 200, 200]);
  });

  it('[PROD-017] each activity shows its title, owner’s name, state and last change; an archived one its removal date', async () => {
    // Arrange
    const live = await tb.content(owner.principal.userId, { title: `Kvis ${tag}`, status: 'published' });
    const gone = await tb.content(owner.principal.userId, { title: `Arkiv ${tag}` });
    await tb.db.h5PContent.update({
      where: { id: gone },
      data: { archivedAt: new Date('2026-12-01T10:00:00Z') },
    });
    // Act
    const res = await list(admin, `?q=${encodeURIComponent(`Kvis ${tag}`)}`);
    const archived = await list(admin, `?q=${encodeURIComponent(`Arkiv ${tag}`)}`);
    // Assert
    expect(res.body).toMatchObject({ page: 1, pageSize: 50, total: 1 });
    expect(res.body.items).toEqual([
      {
        id: live,
        title: `Kvis ${tag}`,
        ownerName: `Eva Eigar ${tag}`,
        status: 'published',
        archivedAt: null,
        removeAfter: null,
        updatedAt: expect.any(String),
      },
    ]);
    expect(archived.body.items).toEqual([
      expect.objectContaining({
        id: gone,
        archivedAt: '2026-12-01T10:00:00.000Z',
        removeAfter: '2026-12-31T10:00:00.000Z',
      }),
    ]);
  });

  it('[PROD-017] the search finds by title or owner’s name in any case, and the list comes 50 at a time', async () => {
    // Arrange
    const many = await named('author', `Mange Aktivitetar ${tag}`);
    for (let n = 0; n < 51; n += 1) await tb.content(many.principal.userId, { title: `Oppgåve ${n}` });
    const titled = await tb.content(owner.principal.userId, { title: `Særskild ${tag}` });
    // Act
    const first = await list(admin, `?q=${encodeURIComponent(`mange aktivitetar ${tag}`.toUpperCase())}`);
    const second = await list(admin, `?q=${encodeURIComponent(`Mange aktivitetar ${tag}`)}&page=2`);
    const byTitle = await list(admin, `?q=${encodeURIComponent(`særskild ${tag}`)}`);
    // Assert
    expect([first.body.items.length, first.body.total, second.body.items.length]).toEqual([50, 51, 1]);
    expect(byTitle.body.items.map((item: { id: string }) => item.id)).toEqual([titled]);
  });

  it('[PROD-017] a search over 100 characters, an empty search or a page that is not a whole number is 400', async () => {
    // Act
    const answers = await Promise.all(
      [`?q=${'x'.repeat(101)}`, '?q=', '?page=0', '?page=abc', '?page=1&page=2'].map((query) =>
        list(admin, query),
      ),
    );
    // Assert
    expect(answers.map((answer) => answer.status)).toEqual([400, 400, 400, 400, 400]);
  });
});
