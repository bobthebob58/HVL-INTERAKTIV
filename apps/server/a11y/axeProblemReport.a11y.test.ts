/**
 * axe on «Har du problem med HVL Interaktiv?» (PROD-015, D-156) in the two states that `PLAIN_ROUTES` does not reach:
 * the error summary after «Lag e-posten» with nothing answered, and the e-mail's preview after a complete report,
 * in the light theme and with forced colours emulated. Neither state may have a serious or critical violation.
 *
 * Spec: UD-030, PROD-015, UD-013
 */
import type { Page } from 'playwright-core';
import { describe, it } from 'vitest';
import { describeA11y } from './support/a11ySuite.js';
import { scanPage } from './support/axeScan.js';
import { COLOUR_MODES } from './support/catalogue.js';
import { openWebPage } from './support/pages.js';
import { expectOnlyRecorded } from './support/upstreamFindings.js';

/** Presses «Lag e-posten» once React runs the page: the button loses `aria-disabled` only then. */
async function prepare(page: Page): Promise<void> {
  await page.locator('main button.button-primary:not([aria-disabled])').waitFor({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Lag e-posten' }).click();
}

describeA11y('[UD-030] axe on the problem report', (env) => {
  describe.each(COLOUR_MODES)('%s', (mode, forcedColors) => {
    it('[UD-030] the error summary and the e-mail preview have no serious or critical violation', async () => {
      // Arrange
      const { app, browser } = env();
      const context = await browser.newContext({ forcedColors });
      const page = await openWebPage(context, app.base, '/hjelp/problem?lang=nn&fra=%2Fhjelp');
      // Act: nothing answered
      await prepare(page);
      await page.getByRole('alert', { name: /problem/ }).waitFor();
      const errors = await scanPage(page, `${mode}, the problem report with its error summary`);
      // Act: a complete report
      await page.getByRole('radio', { name: 'Spele ein aktivitet' }).check();
      await page.getByRole('textbox', { name: 'Kva skjedde?' }).fill('Knappen «Sjekk» gjer ingenting.');
      await prepare(page);
      await page.getByRole('region', { name: 'Dette blir sendt' }).waitFor();
      const preview = await scanPage(page, `${mode}, the problem report with the e-mail's preview`);
      // Assert
      expectOnlyRecorded(errors, []);
      expectOnlyRecorded(preview, []);
      await context.close();
    });
  });
});
