/**
 * Browser tests of what a screen reader is given when a learner presses «Sjekk» on the real content types (D-078):
 * MultiChoice («Fleirval») and Blanks («Fyll inn orda») put both the score and the written feedback in H5P's live
 * region, the part of the page a screen reader reads aloud when it changes.
 *
 * WHY: axe checks the markup of a page at rest and cannot tell that an announcement never came, so a library update
 * can take the spoken feedback away while every accessibility test passes. H5P.Question writes the announcement for
 * the question types built on it; these two reach it in different ways.
 *
 * Spec: UD-003
 */
import type { Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithBrowser } from '../support/browser.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import {
  checkAnswers,
  openRealPlayer,
  openRealTypesServer,
  type RealTypesServer,
} from '../support/realTypesPlayer.js';
import { describeWithServices } from '../support/services.js';

/** The page's record of every text its live regions have held. */
type ListeningWindow = Window & { spokenTexts?: string[] };

/**
 * Starts to record what the activity's live regions hold.
 * WHY: H5P empties the region again after a tenth of a second, so a test that looked at it now and then could miss
 * the text on a slow machine; an observer sees every change.
 */
async function listen(page: Page): Promise<void> {
  await page.evaluate(() => {
    const spoken: string[] = [];
    (window as ListeningWindow).spokenTexts = spoken;
    const record = () => {
      for (const region of document.querySelectorAll('.h5p-content [aria-live]')) {
        const text = region.textContent.trim();
        if (text && spoken.at(-1) !== text) spoken.push(text);
      }
    };
    new MutationObserver(record).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  });
}

/** Everything the live regions have held since `listen`, in order. */
const spoken = (page: Page): Promise<string> =>
  page.evaluate(() => ((window as ListeningWindow).spokenTexts ?? []).join(' | '));

describeWithServices('what a screen reader is given after «Sjekk»', () => {
  describeWithRealPackages('[UD-003] the real question types', () => {
    let server: RealTypesServer;
    beforeAll(async () => {
      server = await openRealTypesServer();
    }, 180_000);
    afterAll(() => server?.close());

    describeWithBrowser('[UD-003] in Chromium', (browser) => {
      it('[UD-003] MultiChoice: the score and the feedback text are both announced', async () => {
        // Arrange
        const page = await openRealPlayer(browser(), server, 'H5P.MultiChoice');
        await listen(page);
        // Act: the example's first alternative is the right one
        await page.locator('.h5p-answer').nth(0).click();
        await checkAnswers(page);
        // Assert
        await page.locator('.h5p-question-feedback-content-text:visible').waitFor();
        await expect.poll(() => spoken(page)).toContain('Du fekk 1 av 1 poeng');
        expect(await spoken(page)).toContain(
          'Bra! Du kjenner skilnaden mellom undervegs- og sluttvurdering.',
        );
        await page.close();
      }, 60_000);

      it('[UD-003] MultiChoice: a wrong answer has the score and its feedback announced too', async () => {
        // Arrange: H5P announces in another way while buttons are left («Fasit», «Prøv på nytt»)
        const page = await openRealPlayer(browser(), server, 'H5P.MultiChoice');
        await listen(page);
        // Act
        await page.locator('.h5p-answer').nth(1).click();
        await checkAnswers(page);
        // Assert
        const shown = await page.locator('.h5p-question-feedback-content-text:visible').textContent();
        await expect.poll(() => spoken(page)).toContain('Du fekk 0 av 1 poeng');
        expect(shown?.trim()).not.toBe('');
        expect(await spoken(page)).toContain(shown?.trim());
        await page.close();
      }, 60_000);

      it('[UD-003] Blanks: the score and the feedback text are both announced', async () => {
        // Arrange
        const page = await openRealPlayer(browser(), server, 'H5P.Blanks');
        await listen(page);
        // Act: one of the seven words is right
        await page.locator('.h5p-text-input').nth(0).fill('quiz');
        await checkAnswers(page);
        // Assert
        await page.locator('.h5p-question-feedback-content-text:visible').waitFor();
        await expect.poll(() => spoken(page)).toContain('Du fekk 1 av 7 poeng');
        expect(await spoken(page)).toContain('Fleire av felta er ikkje rette enno.');
        await page.close();
      }, 60_000);
    });
  });
});
