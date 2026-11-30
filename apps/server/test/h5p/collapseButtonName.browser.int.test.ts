/**
 * Browser test of the name of the button that collapses or expands every item of a list in H5P's editor, in the real
 * editor with a real Column activity (D-078) at phone width (390 px), where H5P hides the button's text to save room
 * (`no-label`). Chromium's own accessibility tree, what a screen reader gets, names the Column list's button by the
 * text H5P shows and hides, and the name follows H5P when a press changes the button's action; no collapse button
 * of the lists inside the Column's items is left without a name (D-164).
 *
 * Spec: UD-030
 */
import { join } from 'node:path';
import type { Frame, Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithBrowser } from '../support/browser.js';
import { chromiumNodes } from '../support/chromiumAccessibility.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

const PACKAGE = join(REAL_PACKAGES_DIR, 'H5P.Column.h5p');
// WHY: H5P measures the button on hidden copies in a `.h5peditor.offsite` box until the fonts are ready; not those
const BUTTON = ':not(.offsite) > .h5p-editor-flex-wrapper > button.h5peditor-button-collapse';

/** The names Chromium's accessibility tree gives H5P's collapse buttons in the editor frame. */
async function chromiumNames(page: Page): Promise<string[]> {
  return (await chromiumNodes(page, BUTTON, ['button'])).map((node) => node.name);
}

describeWithServices('the name of the editor’s collapse button', () => {
  describeWithRealPackages('[UD-030] in the real editor', () => {
    let tb: HttpTestbed;
    let base: string;
    let author: TestActor;
    let id: string;
    beforeAll(async () => {
      tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      author = await tb.actor('author', { locale: 'nn' });
      id = await tb.importPackage(author, PACKAGE);
      base = await listenOnLoopback(tb.app);
    }, 180_000);
    afterAll(async () => {
      await closeLoopbackServers();
      await tb?.close();
    });

    /** Opens the Column activity's editor at phone width; returns H5P's frame once the button has hidden its text. */
    async function openAtPhoneWidth(page: Page): Promise<Frame> {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.setExtraHTTPHeaders({ [author.header[0]]: author.header[1] });
      await page.goto(`${base}/h5p/edit/${id}`);
      const editor = await (await page.waitForSelector('iframe.h5p-editor-iframe')).contentFrame();
      if (!editor) throw new Error('the editor iframe has no document');
      await editor.locator(`${BUTTON}.no-label`).first().waitFor({ state: 'attached', timeout: 45_000 });
      return editor;
    }

    describeWithBrowser('[UD-030] in Chromium', (browser) => {
      it('[UD-030] names the button by the text H5P hides at phone width, and follows a press (D-164)', async () => {
        // Arrange: the Column's own list comes first; the lists of its items may have buttons of their own
        const page = await browser().newPage();
        const editor = await openAtPhoneWidth(page);
        const label = editor.locator(`${BUTTON} > .label`).first();
        const shown = (await label.textContent())?.trim() ?? '';
        // Act
        const before = await chromiumNames(page);
        await editor.locator(BUTTON).first().click();
        await expect
          .poll(async () => (await label.textContent())?.trim(), { timeout: 15_000 })
          .not.toBe(shown);
        const pressed = (await label.textContent())?.trim() ?? '';
        const after = await chromiumNames(page);
        // Assert
        expect(shown).not.toBe('');
        expect(await label.isVisible()).toBe(false);
        expect(before[0]).toBe(shown);
        expect(after[0]).toBe(pressed);
        expect([...before, ...after].filter((name) => name === '')).toEqual([]);
        await page.close();
      }, 120_000);
    });
  });
});
