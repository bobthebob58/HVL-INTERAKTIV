/**
 * End-to-end test in Chromium of a page left open by one teacher after another teacher signs in in the same browser
 * (D-177): the open page's save is refused, it is not repeated with the other teacher's session, and the page says
 * that someone else is signed in.
 *
 * Spec: AUTH-003
 */
import { chromium, type Browser } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { openRealWebApp, type RealWebApp } from '../test/support/realWebApp.js';
import { describeWithRealWebApp } from '../test/support/realWebAppPrerequisites.js';
import { webText } from '../test/support/webAppTexts.js';
import { COLLEAGUE_KEY, signInColleague, type Colleague } from './support/runColleague.js';

const FLOW_MS = 120_000;

describeWithRealWebApp('[AUTH-003] a page left open when someone else signs in in the same browser', () => {
  let browser: Browser;
  let app: RealWebApp;
  let colleague: Colleague;
  beforeAll(async () => {
    browser = await chromium.launch();
    app = await openRealWebApp(browser);
    colleague = await signInColleague(browser, app.tb);
  }, 240_000);
  afterAll(async () => {
    await browser?.close();
    await app?.close();
  });

  it(
    '[AUTH-003] the first teacher’s page saves nothing as the second, and says that someone else is signed in',
    async () => {
      // Arrange: teacher A has the activity's edit tab open, with the formative-use notice
      const context = await browser.newContext({ storageState: app.authorStorage });
      const page = await context.newPage();
      await page.goto(`${app.base}/aktivitet/${app.draftId}?fane=edit`);
      const dismiss = page.getByRole('button', { name: webText('notice.formativeUse.dismiss') });
      await dismiss.waitFor();
      // Arrange: teacher B signs in in another tab of the same browser, which replaces A's session (D-131)
      const other = await context.newPage();
      app.tb.mock.feide.nextLogin(COLLEAGUE_KEY);
      await other.goto(`${app.base}/auth/feide/login`);
      await other.getByRole('button', { name: 'Logg ut' }).waitFor({ timeout: 30_000 });
      const dismissals = () =>
        app.tb.db.noticeDismissal.count({ where: { userId: { in: [app.authorId, colleague.userId] } } });
      const alert = page.getByRole('alert').filter({ hasText: webText('session.changed') });
      // Act: A's page saves «Ikkje vis meldinga igjen»
      await dismiss.click();
      await expect
        .poll(async () => (await dismissals()) > 0 || (await alert.isVisible()), { timeout: 15_000 })
        .toBe(true);
      // Assert: nothing saved for either teacher, and A's page says why
      expect(await dismissals()).toBe(0);
      expect(await alert.textContent()).toContain(`✗ ${webText('session.changed')}`);
      expect(await page.getByRole('button', { name: webText('session.reload') }).isVisible()).toBe(true);
      await context.close();
    },
    FLOW_MS,
  );
});
