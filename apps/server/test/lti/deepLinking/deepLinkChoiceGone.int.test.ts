/**
 * Integration tests for placing an activity that is no longer offered (D-210), from the mock Canvas through the whole
 * app: the picker lists an activity, which is then archived or handed over to another owner in another tab, and the
 * placing is refused with its own code. SECURITY: the answer carries no title, and is the same for an activity that
 * exists but is someone else's as for one that does not exist.
 *
 * Spec: LTI-005
 */
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { CANVAS_USERS, type CanvasUser } from '../../../../../tools/mock-platform/mockPlatform.mjs';
import { openAppTestbed, type AppTestbed } from '../../support/appTestbed.js';
import { launchFromCanvas } from '../../support/ltiLaunchDriver.js';
import { describeWithServices } from '../../support/services.js';

describeWithServices('[LTI-005] a chosen activity that is no longer offered', () => {
  let tb: AppTestbed;
  let teacher: CanvasUser;
  let teacherId: string;
  let colleagueId: string;
  let foreign: string;
  beforeAll(async () => {
    tb = await openAppTestbed();
    teacher = { sub: `teacher-${randomUUID()}`, roles: CANVAS_USERS.teacher.roles };
    const first = await launchFromCanvas(tb.app, tb.mock.canvas, {
      messageType: 'LtiDeepLinkingRequest',
      user: teacher,
    });
    teacherId = (await tb.lti.resolveLtik(first.ltik ?? '')).principal.userId;
    colleagueId = await tb.staffAccount();
    foreign = await tb.activity(colleagueId, { published: true, title: 'Andre sin' });
  }, 60_000);
  afterAll(() => tb.close());

  const deepLink = async () => {
    const run = await launchFromCanvas(tb.app, tb.mock.canvas, {
      messageType: 'LtiDeepLinkingRequest',
      user: teacher,
      placement: 'assignment_selection',
    });
    return run.ltik ?? '';
  };
  const answer = (ltik: string, contentIds: string[]) =>
    request(tb.app)
      .post('/lti/deeplink/response')
      .set('Authorization', `Bearer ${ltik}`)
      .set('Accept', 'application/json')
      .send({ contentIds });

  it.each([
    ['archived', (): { archivedAt?: Date; ownerUserId?: string } => ({ archivedAt: new Date() })],
    ['handed over to another owner', () => ({ ownerUserId: colleagueId })],
  ])(
    '[LTI-005] an activity %s after the page was drawn is refused as no longer offered, without its title',
    async (_name, change) => {
      // Arrange: the page lists the activity, then it changes in another tab
      const title = `Borte ${randomUUID()}`;
      const gone = await tb.activity(teacherId, { published: true, title });
      const ltik = await deepLink();
      const page = await request(tb.app).get(`/lti/deeplink?ltik=${encodeURIComponent(ltik)}`);
      expect(page.text).toContain(`value="${gone}"`);
      await tb.db.h5PContent.update({ where: { id: gone }, data: change() });
      // Act
      const res = await answer(ltik, [gone]);
      // Assert
      expect(res.status).toBe(404);
      expect(res.body.errorCode).toBe('hvl:deep-link-choice-gone');
      expect(JSON.stringify(res.body)).not.toContain(title);
      expect(res.body.jwt).toBeUndefined();
    },
  );

  it('[LTI-005] a choice no longer offered answers the same whether the activity exists or not', async () => {
    // Act
    const ltik = await deepLink();
    const [unknown, colleagues] = await Promise.all([answer(ltik, [randomUUID()]), answer(ltik, [foreign])]);
    // Assert
    expect({ status: unknown.status, body: unknown.body }).toEqual({
      status: colleagues.status,
      body: colleagues.body,
    });
    expect(JSON.stringify(colleagues.body)).not.toContain('Andre sin');
  });
});
