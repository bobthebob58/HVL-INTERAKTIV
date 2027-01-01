/**
 * Integration tests for the picker's «Lag ny aktivitet» box (D-201) through the whole app, with the web app running
 * (a stub) and the mock Canvas, which links Feide accounts (`feideLinking: true`): a teacher's first Deep Linking
 * launch, before any Feide login, shows the box with the line that the first time needs one reopening; after a Feide
 * login, the next launch joins the accounts, and the line is gone, with the advice that the accounts may not be joined,
 * on the page and in the list the update script asks for; and the server serves the update script the box
 * needs, which the page loads in its head. Where no box is offered is held by the unit test of the offer
 * (deepLinkCreateOffer.test.ts) and by the list route's test without the web app.
 *
 * Spec: LTI-005, AUTH-005, PROD-001
 */
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { CANVAS_USERS, type CanvasUser } from '../../../../../tools/mock-platform/mockPlatform.mjs';
import { t } from '../../../src/i18n/translate.js';
import { openAppTestbed, type AppTestbed } from '../../support/appTestbed.js';
import { loginWithFeide } from '../../support/feideTestbed.js';
import { launchFromCanvas } from '../../support/ltiLaunchDriver.js';
import { describeWithServices } from '../../support/services.js';

const FEIDE_LOGIN = { feide_login: '$Canvas.user.loginId' };
const FIRST_TIME = 'id="deep-link-first-time"';

describeWithServices('[LTI-005] the «Lag ny aktivitet» box in the picker', () => {
  let tb: AppTestbed;
  beforeAll(async () => {
    tb = await openAppTestbed(undefined, {
      web: { dev: false, handle: async (_req, res) => void res.end('web') },
    });
  }, 60_000);
  afterAll(() => tb?.close());

  /** A new HVL employee in the mock Feide, and their Canvas user whose login ID is that Feide ID. */
  const person = () => {
    const key = `t${randomUUID().slice(0, 8)}`;
    const feide = tb.mock.feide.addUser({ key, affiliations: ['employee', 'staff', 'member'] });
    const canvas: CanvasUser = {
      sub: `canvas-${randomUUID()}`,
      roles: CANVAS_USERS.teacher.roles,
      loginId: feide.feideId ?? '',
    };
    return { key, canvas };
  };
  const pickerOf = async (user: CanvasUser) => {
    const run = await launchFromCanvas(tb.app, tb.mock.canvas, {
      messageType: 'LtiDeepLinkingRequest',
      user,
      custom: FEIDE_LOGIN,
    });
    const ltik = run.ltik ?? '';
    const page = await request(tb.app).get(`/lti/deeplink?ltik=${encodeURIComponent(ltik)}`);
    const list = await request(tb.app).get('/lti/deeplink/list').set('Authorization', `Bearer ${ltik}`);
    return { status: page.status, text: page.text, list: String(list.body.html) };
  };

  it('[LTI-005] a first launch before any Feide login shows the box, with the first-time line', async () => {
    // Arrange
    const p = person();
    // Act
    const page = await pickerOf(p.canvas);
    // Assert
    expect(page.status).toBe(200);
    expect(page.text).toContain(t('deepLink.create.title', {}, 'nn'));
    expect(page.text).toContain('href="/laeringsdesign?lang=nn&amp;kjelde=canvas"');
    expect(page.text).toContain(FIRST_TIME);
    // WHY: in the head and not deferred, so the update script listens before any control shows (D-218).
    expect(page.text.split('</head>')[0]).toContain('<script src="/static/lti/deepLinkRefresh.js"></script>');
    expect(page.text).toContain(t('deepLink.emptyOtherAccount', {}, 'nn'));
    expect(page.text).toContain(page.list);
  });

  it('[AUTH-005] after a Feide login, the next launch joins the accounts and the first-time line is gone', async () => {
    // Arrange: Canvas first, then the portal's Feide login in the new tab
    const p = person();
    const before = await pickerOf(p.canvas);
    await loginWithFeide({ app: tb.app, feide: tb.mock.feide }, p.key);
    // Act: the teacher closes the picker and opens it again
    const after = await pickerOf(p.canvas);
    // Assert
    expect(before.text).toContain(FIRST_TIME);
    expect(after.text).toContain(t('deepLink.create.title', {}, 'nn'));
    expect(after.text).not.toContain(FIRST_TIME);
    expect(after.list).toContain(t('deepLink.empty', {}, 'nn'));
    expect(after.list).not.toContain(t('deepLink.emptyOtherAccount', {}, 'nn'));
    expect(after.text).toContain(after.list);
  });

  it('[LTI-005] the server serves the picker’s update script as JavaScript', async () => {
    const script = await request(tb.app).get('/static/lti/deepLinkRefresh.js');
    expect(script.status).toBe(200);
    expect(script.type).toBe('text/javascript');
    expect(script.text).toContain('hvliDeepLinkRefresh');
  });
});
