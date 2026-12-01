/**
 * axe on a portal page that shows «Ein annan brukar er no logga inn i denne nettlesaren» (D-177), a state that
 * `PLAIN_ROUTES` does not reach, in the light theme and with forced colours emulated: no serious or critical
 * violation, and the message is an alert with its icon, text and reload button.
 *
 * Spec: UD-030, AUTH-003, UD-003
 */
import { describe, expect, it } from 'vitest';
import { describeA11y } from './support/a11ySuite.js';
import { scanPage } from './support/axeScan.js';
import { COLOUR_MODES } from './support/catalogue.js';
import { openWebPage } from './support/pages.js';
import { expectOnlyRecorded } from './support/upstreamFindings.js';

const TEXT = 'Ein annan brukar er no logga inn i denne nettlesaren.';

describeA11y('[UD-030] axe on the alert that someone else is signed in', (env) => {
  describe.each(COLOUR_MODES)('%s', (mode, forcedColors) => {
    it('[UD-030] the start page with the alert has no serious or critical violation', async () => {
      // Arrange: the signed-in author's start page
      const { app, browser } = env();
      const context = await browser.newContext({ forcedColors, storageState: app.authorStorage });
      const page = await openWebPage(context, app.base, '/');
      await page.getByRole('button', { name: 'Logg ut' }).waitFor({ timeout: 30_000 });
      // Act: the page is told what a refused request found (../../web/src/api/csrfRetry.ts)
      await page.evaluate(() => window.dispatchEvent(new Event('hvl:session-changed')));
      const alert = page.getByRole('alert').filter({ hasText: TEXT });
      await alert.waitFor();
      const report = await scanPage(
        page,
        `${mode}, the start page with the alert that someone else is signed in`,
      );
      // Assert
      expectOnlyRecorded(report, []);
      expect(await alert.textContent()).toContain(`✗ ${TEXT}`);
      expect(await alert.getByRole('button', { name: 'Last inn sida på nytt' }).isVisible()).toBe(true);
      await context.close();
    });
  });
});
