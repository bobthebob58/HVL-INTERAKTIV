/**
 * Browser test of the editor page of an activity that needs a library whose folder holds no `library.json`: the page
 * says why the activity cannot be opened, and «Lagre» cannot be pressed, so the author cannot store a damaged version.
 *
 * Spec: H5P-004, UD-013
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithBrowser } from '../support/browser.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { describeWithServices } from '../support/services.js';
import { unfinish } from '../support/unfinishedLibraries.js';

const SLOW = 60_000;

describeWithServices('[H5P-004] the editor page while a library is unfinished', () => {
  let tb: HttpTestbed;
  let author: TestActor;
  let id: string;
  let base: string;
  let restore: (() => void) | undefined;
  beforeAll(async () => {
    tb = await openHttpTestbed();
    author = await tb.actor('author');
    id = await tb.activity(author);
    restore = await unfinish(tb.runtime, 'H5P.MultiChoice-1.16');
    base = await listenOnLoopback(tb.app);
  }, SLOW);
  afterAll(async () => {
    await closeLoopbackServers();
    restore?.();
    await tb?.close();
  });

  describeWithBrowser('[H5P-004] in the browser', (browser) => {
    it('[H5P-004] [UD-013] it gives the server’s reason, and nothing can be saved', async () => {
      // Arrange
      const page = await browser().newPage();
      try {
        await page.setExtraHTTPHeaders({ [author.header[0]]: author.header[1] });
        // Act
        await page.goto(`${base}/h5p/edit/${id}`, { timeout: SLOW });
        const status = page.locator('#hvl-editor-status', { hasText: 'H5P.MultiChoice 1.16' });
        await status.waitFor({ timeout: SLOW });
        // Assert
        expect(await status.textContent()).toMatch(/^Aktiviteten kan ikkje opnast/);
        expect(await page.locator('#hvl-editor-save').isDisabled()).toBe(true);
      } finally {
        await page.close();
      }
    }, 90_000);
  });
});
