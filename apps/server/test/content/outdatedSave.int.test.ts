/**
 * Integration tests of a save from a form that is older than the stored activity (D-248): it stores nothing and says so
 * with 409 `hvl:content-outdated`, and the author's answer lets it through for exactly the version they were asked about.
 * Who may learn of it, and what does not make a form old: ./outdatedSaveOthers.int.test.ts.
 *
 * Spec: PROD-013, PROD-003, H5P-006, UD-013
 */
import type { Express } from 'express';
import type { Response } from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { contentRouteGuards } from '../../src/content/contentRouteGuards.js';
import { RedisContentWriteLock } from '../../src/content/ContentWriteLock.js';
import { LOCALES, t } from '../../src/i18n/translate.js';
import { connectRedis, type Redis } from '../../src/infra/redisClient.js';
import type { ValidationInput } from '../../src/validation/types.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { newLearner } from '../support/learnerStateFixtures.js';
import { openForm } from '../support/openedForm.js';
import { altError } from '../support/publishFixtures.js';
import { requestAs } from '../support/requestAs.js';
import { describeWithServices, serviceEnv } from '../support/services.js';

const missingAlt = (input: ValidationInput) =>
  JSON.stringify(input.params).includes('utan alt') ? [altError] : [];
const FINGERPRINT = /^[0-9a-f]{64}$/;
/** What a test reads of an answer: the status, and the machine code of a refusal. */
const answered = (res: Response) => [res.status, (res.body as { errorCode?: string }).errorCode];
const OUTDATED = [409, 'hvl:content-outdated'];

describeWithServices('[PROD-013] a save from a form that is older than the stored activity', () => {
  let tb: HttpTestbed;
  let redis: Redis;
  let app: Express;
  let author: TestActor;
  const questionOf = async (id: string) => {
    const { params } = await tb.db.h5PContent.findUniqueOrThrow({ where: { id } });
    return (params as { question: string }).question;
  };

  beforeAll(async () => {
    tb = await openHttpTestbed();
    redis = await connectRedis(serviceEnv().REDIS_URL);
    author = await tb.actor('author');
    const writeLock = new RedisContentWriteLock(redis);
    const deps = { db: tb.db, validator: missingAlt, clock: () => new Date(), writeLock };
    app = tb.appWith(contentRouteGuards(deps, tb.runtime.editor));
  }, 60_000);
  afterAll(async () => {
    await redis?.quit();
    await tb?.close();
  });

  it('[PROD-013] [H5P-006] two forms: the second save is refused, and the first one’s work is still stored', async () => {
    // Arrange
    const id = await tb.activity(author);
    const [first, second] = [await openForm(app, author, id), await openForm(app, author, id)];
    // Act
    const saved = await first.save('Frå Anna');
    const refused = await second.save('Frå Kari');
    // Assert
    expect([answered(saved), answered(refused)]).toEqual([[200, undefined], OUTDATED]);
    expect(refused.body).toMatchObject({ success: false, httpStatusCode: 409, stored: first.basedOn() });
    expect(refused.body.message).toBe(t('error.contentOutdated', {}, 'nn'));
    expect(await questionOf(id)).toBe('Frå Anna');
  });

  it('[PROD-013] one form is saved again and again without a question, each time with the new fingerprint', async () => {
    // Arrange
    const id = await tb.activity(author);
    const form = await openForm(app, author, id);
    const seen = [form.basedOn()];
    // Act
    for (const question of ['Ein', 'To', 'Tre']) {
      expect(answered(await form.save(question))).toEqual([200, undefined]);
      seen.push(form.basedOn());
    }
    // Assert
    expect(seen).toEqual(Array.from({ length: 4 }, () => expect.stringMatching(FINGERPRINT)));
    expect(new Set(seen).size).toBe(4);
  });

  it('[PROD-013] «Lagre likevel» replaces the version the author was asked about, and asks again after a third save', async () => {
    // Arrange
    const id = await tb.activity(author);
    const [anna, kari] = [await openForm(app, author, id), await openForm(app, author, id)];
    await anna.save('Frå Anna');
    const askedAbout = (await kari.save('Frå Kari')).body as { stored: string };
    await anna.save('Frå Anna igjen');
    // Act
    const tooOld = await kari.save('Frå Kari', { basedOn: askedAbout.stored });
    const between = await questionOf(id);
    const anyway = await kari.save('Frå Kari', { basedOn: (tooOld.body as { stored: string }).stored });
    // Assert
    expect([answered(tooOld), between]).toEqual([OUTDATED, 'Frå Anna igjen']);
    expect([answered(anyway), await questionOf(id)]).toEqual([[200, undefined], 'Frå Kari']);
  });

  it('[PROD-013] two saves at the same moment: one is stored, and the other is asked', async () => {
    // Arrange
    const id = await tb.activity(author);
    const forms = [await openForm(app, author, id), await openForm(app, author, id)];
    // Act
    const answers = await Promise.all(forms.map((form, n) => form.save(`Form ${n}`)));
    // Assert
    const stored = answers.findIndex((res) => res.status === 200);
    expect(answers.map((res) => res.status).sort()).toEqual([200, 409]);
    expect(answered(answers[1 - stored] as Response)).toEqual(OUTDATED);
    expect(await questionOf(id)).toBe(`Form ${stored}`);
  });

  it('[PROD-013] an outdated save that would also reset learners’ progress is asked both questions in turn', async () => {
    // Arrange: a learner has progress, and the second form has one option more
    const id = await tb.activity(author);
    await tb.db.h5PUserData.create({
      data: { contentId: id, dataType: 'state', learnerKey: newLearner(), contextId: 'k', data: '{}' },
    });
    const [anna, kari] = [await openForm(app, author, id), await openForm(app, author, id, ['Ja', 'Nei'])];
    await anna.save('Frå Anna');
    // Act
    const first = await kari.save('Frå Kari');
    const { stored } = first.body as { stored: string };
    const second = await kari.save('Frå Kari', { basedOn: stored });
    const kept = await questionOf(id);
    const third = await kari.save('Frå Kari', { basedOn: stored, confirmLearnerStateReset: true });
    // Assert
    expect([first, second, third].map(answered)).toEqual([
      OUTDATED,
      [409, 'hvl:learner-state-reset-needed'],
      [200, undefined],
    ]);
    expect([kept, await questionOf(id)]).toEqual(['Frå Anna', 'Frå Kari']);
    expect(answered(await kari.save('Frå Kari igjen'))).toEqual([200, undefined]);
  });

  it('[PROD-003] the question about the newer version comes before the publish gate’s findings', async () => {
    // Arrange
    const id = await tb.activity(author, { published: true });
    const [anna, kari] = [await openForm(app, author, id), await openForm(app, author, id)];
    await anna.save('Frå Anna');
    // Act
    const asked = await kari.save('Bilete utan alt');
    const blocked = await kari.save('Bilete utan alt', {
      basedOn: (asked.body as { stored: string }).stored,
    });
    // Assert
    expect(answered(asked)).toEqual(OUTDATED);
    expect(asked.body).not.toHaveProperty('findings');
    expect(answered(blocked)).toEqual([409, 'hvl:published-save-blocked']);
    expect(blocked.body).not.toHaveProperty('stored');
  });

  it.each(LOCALES)('[UD-013] the refusal is in the saver’s language (%s)', async (locale) => {
    // Arrange
    const who = await tb.actor('author', { locale });
    const id = await tb.activity(who);
    // Act
    const form = await openForm(app, who, id);
    const refused = await form.save('Ny', { basedOn: 'an older fingerprint' });
    // Assert
    expect(refused.body.message).toBe(t('error.contentOutdated', {}, locale));
    expect((await requestAs(app, who, 'get', `/h5p/params/${id}`)).body.stored).toBe(form.basedOn());
  });
});
