/**
 * Integration tests for the picker's list route (`GET /lti/deeplink/list`, D-201) from a mock Canvas launch through
 * the whole app: it answers the page's own list region as JSON, takes the ltik only as a Bearer token, refuses every
 * launch but a teacher's Deep Linking launch, is kept by no cache, and lists an activity published after the picker
 * opened. Without the web app the picker offers no «Lag ny aktivitet».
 *
 * Spec: LTI-005, LTI-003, LTI-004, LTI-012
 */
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  CANVAS_USERS,
  type CanvasUser,
  type LaunchSpec,
} from '../../../../../tools/mock-platform/mockPlatform.mjs';
import { t } from '../../../src/i18n/translate.js';
import { openAppTestbed, type AppTestbed } from '../../support/appTestbed.js';
import { launchFromCanvas } from '../../support/ltiLaunchDriver.js';
import { describeWithServices } from '../../support/services.js';

const LIST = '/lti/deeplink/list';

describeWithServices('[LTI-005] the picker’s list route', () => {
  let tb: AppTestbed;
  let teacher: CanvasUser;
  let teacherId: string;
  beforeAll(async () => {
    tb = await openAppTestbed();
    teacher = { sub: `teacher-${randomUUID()}`, roles: CANVAS_USERS.teacher.roles };
    const first = await launchFromCanvas(tb.app, tb.mock.canvas, {
      messageType: 'LtiDeepLinkingRequest',
      user: teacher,
    });
    teacherId = (await tb.lti.resolveLtik(first.ltik ?? '')).principal.userId;
    await tb.activity(teacherId, { published: true, title: 'Brøkar' });
    await tb.activity(teacherId, { title: 'Utkast' });
  }, 60_000);
  afterAll(() => tb.close());

  const deepLink = async (spec: LaunchSpec = {}) =>
    (
      await launchFromCanvas(tb.app, tb.mock.canvas, {
        messageType: 'LtiDeepLinkingRequest',
        user: teacher,
        ...spec,
      })
    ).ltik ?? '';
  const picker = (ltik: string) => request(tb.app).get(`/lti/deeplink?ltik=${encodeURIComponent(ltik)}`);
  const list = (ltik: string) =>
    request(tb.app).get(LIST).set('Authorization', `Bearer ${ltik}`).set('Accept', 'application/json');

  it('[LTI-005] answers the region the page renders, as JSON, for a link and a graded placement', async () => {
    for (const placement of ['link_selection', 'assignment_selection'] as const) {
      // Arrange
      const ltik = await deepLink({ placement });
      const page = await picker(ltik);
      // Act
      const res = await list(ltik);
      // Assert
      expect(res.status).toBe(200);
      expect(res.type).toBe('application/json');
      expect(Object.keys(res.body)).toEqual(['html']);
      expect(String(res.body.html).startsWith('<div id="deep-link-list">')).toBe(true);
      expect(page.text).toContain(String(res.body.html));
    }
  });

  it('[LTI-005] lists an activity published after the picker opened, newest first', async () => {
    // Arrange
    const ltik = await deepLink();
    const page = await picker(ltik);
    const made = await tb.activity(teacherId, { published: true, title: 'Laga i fana' });
    // Act
    const res = await list(ltik);
    // Assert
    expect(page.text).not.toContain(made);
    const html = String(res.body.html);
    expect(html).toContain(`id="activity-${made}" value="${made}"`);
    expect(html.indexOf(made)).toBeLessThan(html.indexOf('Brøkar'));
  });

  it('[LTI-003] takes the ltik only as a Bearer token: none, or one in the address, is 401', async () => {
    // Arrange
    const ltik = await deepLink();
    // Act
    const none = await request(tb.app).get(LIST).set('Accept', 'application/json');
    const inQuery = await request(tb.app)
      .get(`${LIST}?ltik=${encodeURIComponent(ltik)}`)
      .set('Accept', 'application/json');
    const both = await list(ltik).query({ ltik });
    // Assert
    expect([none.status, inQuery.status, both.status]).toEqual([401, 401, 401]);
    expect(JSON.stringify([none.body, inQuery.body, both.body])).not.toContain(ltik);
  });

  it('[LTI-004] refuses the ltik of a resource-link launch, a teacher’s or a learner’s, with 403', async () => {
    // Arrange
    const contentId = await tb.activity(teacherId, { published: true, title: 'Spelt' });
    const launches = await Promise.all(
      [teacher, CANVAS_USERS.student].map((user) =>
        launchFromCanvas(tb.app, tb.mock.canvas, { user, custom: { contentId } }),
      ),
    );
    // Act
    const answers = await Promise.all(launches.map((run) => list(run.ltik ?? '')));
    // Assert
    expect(answers.map((res) => res.status)).toEqual([403, 403]);
    expect(answers.map((res) => res.body.errorCode)).toEqual([
      'hvl:deep-link-not-allowed',
      'hvl:deep-link-not-allowed',
    ]);
  });

  it('[LTI-003] is kept by no cache, sent with no Referer and not read as another type', async () => {
    const res = await list(await deepLink());
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['referrer-policy']).toBe('no-referrer');
  });

  it('[LTI-005] without the web app, the picker offers no «Lag ny aktivitet» and loads no update script', async () => {
    const page = await picker(await deepLink());
    expect(page.text).not.toContain(t('deepLink.create.title', {}, 'nn'));
    expect(page.text).not.toContain('deepLinkRefresh.js');
  });
});
