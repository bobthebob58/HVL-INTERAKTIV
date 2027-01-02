/**
 * Integration tests around the question to an author whose form is older than the stored activity (D-248): what does not
 * make a form old (publishing, visibility, a save without a fingerprint), the first save of a new activity, what an
 * answer says when the fingerprint cannot be trusted, and that only a person who may edit learns any of it.
 * The question itself: ./outdatedSave.int.test.ts.
 *
 * Spec: PROD-013, H5P-006, SEC-008
 */
import type { Express } from 'express';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { contentRouteGuards } from '../../src/content/contentRouteGuards.js';
import { InProcessContentWriteLock, type ContentWriteLock } from '../../src/content/ContentWriteLock.js';
import { authError } from '../../src/http/authErrors.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { openForm } from '../support/openedForm.js';
import { requestAs } from '../support/requestAs.js';
import { describeWithServices } from '../support/services.js';

const BODY = {
  library: 'H5P.MultiChoice 1.16',
  params: { params: { question: 'Ny', answers: ['Ja'] }, metadata: { title: 'Q', license: 'U' } },
};

/** A lock whose lease is another holder's from the third time the work asks for it, which is after the write. */
const lostAfterTheWrite = (lock: ContentWriteLock): ContentWriteLock => ({
  hold: (contentId, work) =>
    lock.hold(contentId, () => {
      let asked = 0;
      const confirm = async () => {
        asked += 1;
        if (asked > 2) throw authError('hvl:content-changed');
      };
      return work({ confirm });
    }),
});

describeWithServices('[PROD-013] what an author’s form knows about the stored activity', () => {
  let tb: HttpTestbed;
  let app: Express;
  let author: TestActor;
  let colleague: TestActor;
  const appWith = (writeLock: ContentWriteLock) =>
    tb.appWith(
      contentRouteGuards(
        { db: tb.db, validator: () => [], clock: () => new Date(), writeLock },
        tb.runtime.editor,
      ),
    );
  const rowOf = (id: string) => tb.db.h5PContent.findUniqueOrThrow({ where: { id } });

  beforeAll(async () => {
    tb = await openHttpTestbed();
    app = appWith(new InProcessContentWriteLock());
    author = await tb.actor('author');
    colleague = await tb.actor('author');
  }, 60_000);
  afterAll(() => tb?.close());

  it('[PROD-013] publishing, unpublishing and another visibility do not make a form old', async () => {
    // Arrange
    const id = await tb.activity(author);
    const form = await openForm(app, author, id);
    const changes = [
      { status: 'published', publishedAt: new Date() },
      { visibility: 'organisation' },
      { status: 'draft', publishedAt: null, visibility: 'private' },
    ] as const;
    // Act
    const answers: number[] = [];
    for (const data of changes) {
      await tb.db.h5PContent.update({ where: { id }, data });
      answers.push((await form.save(`Etter ${Object.keys(data).join()}`)).status);
    }
    // Assert
    expect(answers).toEqual([200, 200, 200]);
  });

  it('[PROD-013] a new title alone makes an older form old', async () => {
    // Arrange
    const id = await tb.activity(author);
    const form = await openForm(app, author, id);
    await tb.db.h5PContent.update({ where: { id }, data: { title: 'Ny tittel' } });
    // Act
    const refused = await form.save('Kva?');
    // Assert
    expect([refused.status, refused.body.errorCode]).toEqual([409, 'hvl:content-outdated']);
  });

  it('[H5P-006] a save without a fingerprint is stored as before; one that is no text is 400', async () => {
    // Arrange
    const id = await tb.activity(author);
    const [anna, old] = [await openForm(app, author, id), await openForm(app, author, id)];
    await anna.save('Frå Anna');
    // Act
    const wrong = await Promise.all([1, null, {}].map((basedOn) => old.save('Feil', { basedOn })));
    const stored = await old.save('Utan', { basedOn: undefined });
    // Assert
    expect(wrong.map((res) => res.status)).toEqual([400, 400, 400]);
    expect(stored.status).toBe(200);
    expect(await rowOf(id)).toMatchObject({ params: { question: 'Utan' } });
  });

  it('[PROD-013] the first save of a new activity gives the fingerprint its second save needs', async () => {
    // Act
    const created = await requestAs(app, author, 'post', '/h5p/content').send(BODY);
    const { contentId, stored } = created.body as { contentId: string; stored: string };
    const again = () =>
      requestAs(app, author, 'put', `/h5p/content/${contentId}`).send({ ...BODY, basedOn: stored });
    const second = await again();
    const other = await requestAs(app, author, 'put', `/h5p/content/${contentId}`).send({
      ...BODY,
      params: { ...BODY.params, params: { question: 'Frå ei anna fane', answers: ['Ja'] } },
    });
    const third = await again();
    // Assert
    expect(created.status).toBe(201);
    expect([second.status, other.status, third.status]).toEqual([200, 200, 409]);
  });

  it('[PROD-013] a save whose lease ends right after the write is stored, and its answer gives no fingerprint', async () => {
    // Arrange
    const id = await tb.activity(author);
    const lost = appWith(lostAfterTheWrite(new InProcessContentWriteLock()));
    // Act
    const res = await (await openForm(lost, author, id)).save('Lagra likevel');
    // Assert: the row could be another save's by now, and the form must not take that one for its own
    expect([res.status, res.body]).toEqual([200, { contentId: id }]);
    expect(await rowOf(id)).toMatchObject({ params: { question: 'Lagra likevel' } });
  });

  it('[PROD-013] a save while the form is being loaded makes that form old, and is not overwritten unseen', async () => {
    // Arrange: the other save is stored after the fingerprint is read and before the parameters are
    const id = await tb.activity(author);
    const other = await openForm(app, author, id);
    const { ajax } = tb.runtime;
    const getContentParameters: typeof ajax.getContentParameters = async (...args) => {
      const loaded = await ajax.getContentParameters(...args);
      await other.save('Midt i lastinga');
      return loaded;
    };
    const gate = contentRouteGuards(
      { db: tb.db, validator: () => [], clock: () => new Date() },
      tb.runtime.editor,
    );
    const slow = tb.appWith({
      ...gate,
      ajax: Object.assign(Object.create(ajax) as typeof ajax, { getContentParameters }),
    });
    // Act
    const form = await openForm(slow, author, id);
    const refused = await form.save('Bygd på den gamle');
    // Assert
    expect([refused.status, refused.body.errorCode]).toEqual([409, 'hvl:content-outdated']);
    expect(await rowOf(id)).toMatchObject({ params: { question: 'Midt i lastinga' } });
  });

  it('[SEC-008] a colleague who may open the activity but not edit it learns neither the fingerprint nor the 409', async () => {
    // Arrange
    const id = await tb.activity(author, { published: true });
    // Act
    const opened = await requestAs(app, colleague, 'get', `/h5p/params/${id}`);
    const saves = ['', 'an older fingerprint'].map((basedOn) =>
      requestAs(app, colleague, 'put', `/h5p/content/${id}`).send({ ...BODY, basedOn }),
    );
    const refused = await Promise.all(saves);
    // Assert
    expect(opened.body).not.toHaveProperty('stored');
    expect(refused.map((res) => res.status)).toEqual([403, 403]);
    for (const res of refused) expect(res.body).not.toHaveProperty('stored');
    expect((await rowOf(id)).params).toMatchObject({ question: 'Kva?' });
  });
});
