/**
 * Browser tests of the H5P editor's messages with HVL's theme (D-158), in the real editor with a real ImageHotspots
 * activity (D-078) written in nynorsk: an empty title and a refused SVG upload show «✗ Feil:» in front of the
 * message, a screen reader gets «Feil:» without the icon, and the message box carries the interface language and is
 * a polite live region. For an author whose interface is English, the box says «✗ Error:» and is marked `en`, while
 * the editor's frame keeps the activity's `nn`. Once the title is filled in again, H5P counts the field as valid.
 *
 * Spec: UD-013, UD-010, UD-003
 */
import { join } from 'node:path';
import type { Frame, Locator, Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithBrowser } from '../support/browser.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

const PACKAGE = join(REAL_PACKAGES_DIR, 'H5P.ImageHotspots.h5p');
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>');

/** What a message box shows and how it is marked: its text, the drawn prefix, what a screen reader gets. */
async function messageOf(box: Locator) {
  const message = box.locator('p').first();
  await message.waitFor({ timeout: 30_000 });
  return {
    text: (await message.textContent()) ?? '',
    drawn: await message.evaluate((p) => getComputedStyle(p, '::before').content),
    // WHY: the snapshot is YAML and escapes the quotes H5P puts around a field's name.
    read: (await box.ariaSnapshot()).replaceAll('\\"', '"'),
    lang: await box.getAttribute('lang'),
    live: await box.getAttribute('aria-live'),
  };
}

describeWithServices('the H5P editor’s messages', () => {
  describeWithRealPackages('[UD-013] in the real editor', () => {
    let tb: HttpTestbed;
    let base: string;
    const authors: Record<'nn' | 'en', { actor: TestActor; id: string }> = {} as never;
    beforeAll(async () => {
      tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      for (const locale of ['nn', 'en'] as const) {
        const actor = await tb.actor('author', { locale });
        authors[locale] = { actor, id: await tb.importPackage(actor, PACKAGE) };
      }
      base = await listenOnLoopback(tb.app);
    }, 180_000);
    afterAll(async () => {
      await closeLoopbackServers();
      await tb?.close();
    });

    /** Opens the editor page of the author's activity and returns H5P's editor frame once the form is built. */
    async function openEditor(page: Page, locale: 'nn' | 'en'): Promise<Frame> {
      const { actor, id } = authors[locale];
      await page.setExtraHTTPHeaders({ [actor.header[0]]: actor.header[1] });
      await page.goto(`${base}/h5p/edit/${id}`);
      const editor = await (await page.waitForSelector('iframe.h5p-editor-iframe')).contentFrame();
      if (!editor) throw new Error('the editor iframe has no document');
      await editor.locator('.field-name-extraTitle input').waitFor({ timeout: 45_000 });
      return editor;
    }

    /** Empties the activity's title and leaves the field, which is when H5P checks it. */
    async function emptyTitle(editor: Frame): Promise<Locator> {
      const title = editor.locator('.field-name-extraTitle input');
      await title.fill('');
      await title.press('Tab');
      return editor.locator('.field-name-extraTitle > .h5p-errors');
    }

    describeWithBrowser('[UD-013] in Chromium', (browser) => {
      it('[UD-013] an empty title shows «✗ Feil:», read as «Feil:», and the field is valid again once filled in', async () => {
        // Arrange
        const page = await browser().newPage();
        const editor = await openEditor(page, 'nn');
        // Act
        const box = await emptyTitle(editor);
        const shown = await messageOf(box);
        await editor.locator('.field-name-extraTitle input').fill('Læringsdesign i tre fasar');
        await editor.locator('.field-name-extraTitle input').press('Tab');
        // Assert
        expect(shown.text).toContain('påkravd');
        expect(shown.drawn).toBe('"✗ Feil:" / "Feil:"');
        expect(shown.read).toContain(`Feil: ${shown.text}`);
        expect(shown.read).not.toContain('✗');
        expect([shown.lang, shown.live]).toEqual(['nn', 'polite']);
        await expect.poll(() => box.evaluate((b) => b.children.length)).toBe(0);
        expect(await editor.locator('.field-name-extraTitle input.error').count()).toBe(0);
        await page.close();
      }, 90_000);

      it('[UD-013] a refused SVG upload shows «✗ Feil:» in front of the refusal', async () => {
        // Arrange
        const page = await browser().newPage();
        const editor = await openEditor(page, 'nn');
        const image = editor.locator('.field-name-image').first();
        // Act
        const [chooser] = await Promise.all([
          page.waitForEvent('filechooser'),
          image.locator('a.thumbnail').click(),
        ]);
        await chooser.setFiles({ name: 'diagram.svg', mimeType: 'image/svg+xml', buffer: SVG });
        // WHY: the field's own box is its last child; the copyright dialog before it has boxes of its own.
        const shown = await messageOf(image.locator(':scope > .h5p-errors'));
        // Assert
        expect(shown.text).toContain('SVG-filer kan ikkje lastast opp');
        expect(shown.drawn).toBe('"✗ Feil:" / "Feil:"');
        expect(shown.read).toContain(`Feil: ${shown.text}`);
        expect([shown.lang, shown.live]).toEqual(['nn', 'polite']);
        await page.close();
      }, 90_000);

      it('[UD-010] with an English interface, the box says «✗ Error:» and carries lang en in an nn activity', async () => {
        // Arrange
        const page = await browser().newPage();
        const editor = await openEditor(page, 'en');
        // Act
        const shown = await messageOf(await emptyTitle(editor));
        const frameLang = await editor.evaluate(() => document.documentElement.lang);
        // Assert
        expect(frameLang).toBe('nn');
        expect(shown.drawn).toBe('"✗ Error:" / "Error:"');
        expect(shown.read).toContain(`Error: ${shown.text}`);
        expect([shown.lang, shown.live]).toEqual(['en', 'polite']);
        await page.close();
      }, 90_000);
    });
  });
});
