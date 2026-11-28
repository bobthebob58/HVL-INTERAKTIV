/**
 * Browser test of the built web app without a support address (D-156): no page shows the problem report link, in
 * the portal or in Canvas, the help page has no line about it, and the report page itself says that reporting is not
 * set up and leads to the help page.
 *
 * Spec: PROD-015
 */
import { describe, expect, it } from 'vitest';
import { describeWithBrowser } from '../support/browser.js';
import { LTIK, openWebPage, serveBuiltWebApp, WEB_APP_BUILT } from './webTestServer.js';

(WEB_APP_BUILT ? describe : describe.skip)('[PROD-015] the web app without a support address', () => {
  const base = serveBuiltWebApp();

  describeWithBrowser('[PROD-015] in Chromium', (browser) => {
    it.each(['/', '/hjelp', '/personvern', `/app/play?ltik=${LTIK}`])(
      '[PROD-015] %s shows no problem report link',
      async (path) => {
        // Act
        const { page, problems } = await openWebPage(browser(), `${base()}${path}`);
        // Assert
        expect(problems).toEqual([]);
        expect(await page.locator('a[href^="/hjelp/problem"]').count()).toBe(0);
        expect(await page.getByRole('contentinfo').getByRole('link').count()).toBe(1);
        await page.close();
      },
    );

    it('[PROD-015] the report page says reporting is not set up, and leads to the help page', async () => {
      // Act
      const { page, problems } = await openWebPage(
        browser(),
        `${base()}/hjelp/problem?lang=nn&fra=%2Fapp%2Fplay`,
      );
      // Assert
      expect(problems).toEqual([]);
      expect(await page.locator('a[href^="/hjelp/problem"]').count()).toBe(0);
      expect(await page.getByRole('main').getByRole('textbox').count()).toBe(0);
      expect(
        await page
          .getByText('Det er ikkje sett opp noka adresse for slike meldingar enno.', { exact: false })
          .count(),
      ).toBe(1);
      expect(await page.getByRole('link', { name: 'Til hjelpesida' }).getAttribute('href')).toBe(
        '/hjelp?lang=nn',
      );
      await page.close();
    });
  });
});
