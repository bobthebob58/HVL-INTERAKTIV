/**
 * Browser tests of the link from a field of H5P's editor to its message (D-165), in the real editor with real
 * activities (D-078) written in nynorsk: Chromium's own accessibility tree, what a screen reader gets, describes an
 * emptied title by «Feil: …» and marks it invalid, and drops both once the title is filled in again; an emptied
 * rich-text question is described and marked the same when the author comes back to it, in CKEditor's editable area,
 * also after leaving the running CKEditor and coming back, and is neither once filled in again.
 *
 * Spec: UD-013
 */
import { join } from 'node:path';
import type { Frame, Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithBrowser } from '../support/browser.js';
import { chromiumNodes, type ChromiumNode } from '../support/chromiumAccessibility.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

const TITLE = '.field-name-extraTitle';
const QUESTION = '.field-name-question';

/** The one node Chromium exposes for the element `selector` names, once `ready` holds for it. */
async function nodeOf(page: Page, selector: string, roles: string[], ready: (node: ChromiumNode) => boolean) {
  let found: ChromiumNode | undefined;
  await expect
    .poll(
      async () => {
        found = (await chromiumNodes(page, selector, roles))[0];
        return found !== undefined && ready(found);
      },
      { timeout: 30_000 },
    )
    .toBe(true);
  return found!;
}

describeWithServices('the link from a field of the H5P editor to its message', () => {
  describeWithRealPackages('[UD-013] in the real editor', () => {
    let tb: HttpTestbed;
    let base: string;
    let author: TestActor;
    const ids: Record<'hotspots' | 'choice', string> = { hotspots: '', choice: '' };
    beforeAll(async () => {
      tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      author = await tb.actor('author', { locale: 'nn' });
      ids.hotspots = await tb.importPackage(author, join(REAL_PACKAGES_DIR, 'H5P.ImageHotspots.h5p'));
      ids.choice = await tb.importPackage(author, join(REAL_PACKAGES_DIR, 'H5P.MultiChoice.h5p'));
      base = await listenOnLoopback(tb.app);
    }, 180_000);
    afterAll(async () => {
      await closeLoopbackServers();
      await tb?.close();
    });

    /** Opens the editor page of one of the author's activities; returns H5P's frame once `field` is built. */
    async function openEditor(page: Page, id: string, field: string): Promise<Frame> {
      await page.setExtraHTTPHeaders({ [author.header[0]]: author.header[1] });
      await page.goto(`${base}/h5p/edit/${id}`);
      const editor = await (await page.waitForSelector('iframe.h5p-editor-iframe')).contentFrame();
      if (!editor) throw new Error('the editor iframe has no document');
      await editor.locator(field).first().waitFor({ timeout: 45_000 });
      return editor;
    }

    describeWithBrowser('[UD-013] in Chromium', (browser) => {
      it('[UD-013] an emptied title is described by «Feil: …» and invalid, and neither once filled in (D-165)', async () => {
        // Arrange
        const page = await browser().newPage();
        const editor = await openEditor(page, ids.hotspots, `${TITLE} input`);
        const title = editor.locator(`${TITLE} input`);
        // Act
        await title.fill('');
        await title.press('Tab');
        const message = (await editor.locator(`${TITLE} > .h5p-errors p`).first().textContent()) ?? '';
        const failing = await nodeOf(page, `${TITLE} input`, ['textbox'], (n) => n.invalid === 'true');
        await title.fill('Læringsdesign i tre fasar');
        await title.press('Tab');
        const fixed = await nodeOf(page, `${TITLE} input`, ['textbox'], (n) => n.invalid === 'false');
        // Assert
        expect(message).toContain('påkravd');
        expect(failing.description).toContain(`Feil: ${message}`);
        expect(fixed.description).not.toContain('Feil:');
        await page.close();
      }, 120_000);

      it('[UD-013] an emptied rich-text question is described by «Feil: …» and invalid where the author types on return, also after leaving it, and neither once filled in (D-165)', async () => {
        // Arrange
        const page = await browser().newPage();
        const editor = await openEditor(page, ids.choice, `${QUESTION} .ckeditor`);
        const area = `${QUESTION} .ck-editor__editable`;
        // WHY: while CKEditor runs, H5P's own element of the question is hidden, so this is another field's
        const otherRichText = editor.locator('.field.html .ckeditor:visible').first();
        // Act: empty the question in CKEditor, then move to another rich-text field, which stops the question's
        await editor.locator(`${QUESTION} .ckeditor`).click();
        await editor.locator(area).waitFor({ timeout: 30_000 });
        await editor.locator(area).press('ControlOrMeta+a');
        await editor.locator(area).press('Delete');
        await otherRichText.click();
        const box = editor.locator(`${QUESTION} > .h5p-errors`);
        await box.locator('p').first().waitFor({ timeout: 30_000 });
        const message = (await box.locator('p').first().textContent()) ?? '';
        await editor.locator(`${QUESTION} .ckeditor`).click();
        await editor.locator(area).waitFor({ timeout: 30_000 });
        const back = await nodeOf(page, area, ['textbox'], (n) => n.invalid === 'true');
        // Leave the running CKEditor for the title and come back: CKEditor's view rewrites the area's attributes
        await editor.locator('.field-name-extraTitle input').click();
        await editor.locator(`${area}.ck-blurred`).waitFor({ timeout: 30_000 });
        await editor.locator(area).click();
        await editor.locator(`${area}.ck-focused`).waitFor({ timeout: 30_000 });
        const [again] = await chromiumNodes(page, area, ['textbox']);
        await editor.locator(area).pressSequentially('Kva er læringsdesign?');
        await otherRichText.click();
        await expect.poll(() => box.evaluate((b) => b.children.length), { timeout: 30_000 }).toBe(0);
        const fixed = await editor
          .locator(`${QUESTION} .ckeditor`)
          .evaluate((element) => [
            element.getAttribute('aria-describedby') ?? '',
            element.getAttribute('aria-invalid'),
          ]);
        // Assert
        expect(message).toContain('påkravd');
        expect(back.description).toContain(`Feil: ${message}`);
        expect([again?.invalid, again?.description.includes(`Feil: ${message}`)]).toEqual(['true', true]);
        expect(fixed[0]).not.toContain(await box.getAttribute('id'));
        expect(fixed[1]).toBeNull();
        await page.close();
      }, 150_000);
    });
  });
});
