/**
 * Browser test of the help page in the built web app (D-198): a link in the list at the top of the page moves to
 * its section, whose heading takes the focus and stands clear of the page's header, at phone and at desktop width.
 * The list holds one link per section.
 *
 * Spec: PROD-018, UD-004
 */
import { describe, expect, it } from 'vitest';
import { describeWithBrowser } from '../support/browser.js';
import { openWebPage, serveBuiltWebApp, WEB_APP_BUILT } from './webTestServer.js';

/**
 * A phone and a desktop window. The header is sticky only where there is room (from 768 px), so at phone width it
 * has scrolled away and «clear of the header» is «inside the window».
 */
const WINDOWS = [
  [390, 844],
  [1280, 800],
] as const;

(WEB_APP_BUILT ? describe : describe.skip)('[PROD-018] the help page in the built web app', () => {
  const base = serveBuiltWebApp();

  describeWithBrowser('[PROD-018] the help page in Chromium', (browser) => {
    it.each(WINDOWS)(
      '[PROD-018] at %i px a link in the list moves to its section, clear of the header',
      async (width, height) => {
        // Arrange
        const { page, problems } = await openWebPage(browser(), `${base()}/hjelp?lang=nn`, {
          context: { viewport: { width, height } },
        });
        const list = page.getByRole('navigation', { name: 'På denne sida' });
        // Act
        await list.getByRole('link', { name: 'Vil du setje saman fleire oppgåver?' }).click();
        // Assert
        await page.waitForFunction(() => document.activeElement?.id === 'setje-saman');
        expect(new URL(page.url()).hash).toBe('#setje-saman');
        const place = await page.evaluate(() => {
          const header = document.querySelector('header') as HTMLElement;
          const sticky = getComputedStyle(header).position === 'sticky';
          return {
            headingTop: (document.activeElement as HTMLElement).getBoundingClientRect().top,
            sticky,
            headerBottom: sticky ? header.getBoundingClientRect().bottom : 0,
            windowHeight: window.innerHeight,
          };
        });
        expect(place.sticky).toBe(width >= 768);
        expect(place.headingTop).toBeGreaterThanOrEqual(place.headerBottom);
        expect(place.headingTop).toBeLessThan(place.windowHeight);
        expect(await list.getByRole('link').count()).toBe(10);
        expect(problems).toEqual([]);
        await page.close();
      },
    );
  });
});
