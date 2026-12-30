/**
 * Browser test of a title with quotes and an ampersand in the real «Interaktiv bok» (Interactive Book), which writes
 * the activity's title as text on its cover and in its status bar, and a chapter's title into an attribute of its menu:
 * the reader sees typographic quotes and `&` there, never the characters `&quot;` or `&amp;`.
 *
 * Spec: SEC-008, H5P-002
 */
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { describeWithFullChromium } from '../support/fullChromium.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

/** Two titles in the form a save stores them: `&` as `&amp;`. */
const BOOK = 'Undervising &amp; "vurdering"';
const CHAPTER = 'Mål &amp; "Undervegs"';
const shown = (title: string) => title.replaceAll('"', '”').replaceAll('&amp;', '&');

type Chapter = { metadata: object };

describeWithServices('[SEC-008] a title with quotes in the real «Interaktiv bok»', () => {
  describeWithRealPackages('[SEC-008] on the real content type', () => {
    let tb: HttpTestbed;
    let base: string;
    let learner: TestActor;
    let id: string;
    beforeAll(async () => {
      tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      learner = await tb.actor('learner');
      id = await tb.importPackage(
        await tb.actor('author'),
        join(REAL_PACKAGES_DIR, 'H5P.InteractiveBook.h5p'),
        { published: true },
      );
      const row = await tb.db.h5PContent.findUniqueOrThrow({ where: { id } });
      const params = row.params as { chapters: Chapter[] };
      const [first, ...rest] = params.chapters as [Chapter, ...Chapter[]];
      const chapters = [{ ...first, metadata: { ...first.metadata, title: CHAPTER } }, ...rest];
      const data = {
        metadata: { ...(row.metadata as object), title: BOOK },
        params: { ...params, chapters, showCoverPage: true },
      };
      await tb.db.h5PContent.update({ where: { id }, data });
      base = await listenOnLoopback(tb.app);
    }, 240_000);
    afterAll(async () => {
      await closeLoopbackServers();
      await tb?.close();
    });

    describeWithFullChromium('[SEC-008] in full Chromium', (browser) => {
      it('[SEC-008] its cover, its status bar and its menu show the typographic quote and the ampersand', async () => {
        // Arrange
        const page = await browser().newPage();
        try {
          page.setDefaultTimeout(60_000);
          const errors: string[] = [];
          page.on('pageerror', (error) => errors.push(error.message));
          await page.setExtraHTTPHeaders({ [learner.header[0]]: learner.header[1] });
          // Act and assert: the cover's heading
          await page.goto(`${base}/h5p/play/${id}`);
          const start = page.getByRole('button', { name: 'Les' });
          await start.waitFor();
          const cover = page.locator('.h5p-theme-cover-page').getByRole('heading');
          expect(await cover.allTextContents()).toEqual([shown(BOOK)]);
          // Act and assert: the status bar, once the book is open
          await start.click();
          const status = page.locator(
            '.h5p-interactive-book-status-header .h5p-interactive-book-status-title h2',
          );
          await status.waitFor();
          expect(await status.textContent()).toBe(shown(BOOK));
          // Assert: the hover text of the chapter's row in the menu
          const row = page.locator('.h5p-interactive-book-navigation-chapter-title-text').first();
          await row.waitFor({ state: 'attached' });
          expect(await row.getAttribute('title')).toBe(shown(CHAPTER));
          expect(errors).toEqual([]);
        } finally {
          await page.close();
        }
      }, 180_000);
    });
  });
});
