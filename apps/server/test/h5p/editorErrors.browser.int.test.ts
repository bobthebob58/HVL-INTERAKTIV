/**
 * Browser tests of the H5P editor's messages with HVL's theme (D-158), in the real editor with a real ImageHotspots
 * activity (D-078) written in nynorsk: an empty title and a refused SVG upload show «✗ Feil:» in front of the
 * message; Chromium's own accessibility tree, what a screen reader gets, holds «Feil:» and the message without the
 * icon; the box carries the interface language; the theme's status region says each new message once, and says
 * nothing when H5P checks a field again with the same message. For an author whose interface is English, the box says
 * «✗ Error:» and is marked `en`, while the editor's frame keeps the activity's `nn`. Once the title is filled in
 * again, H5P counts the field as valid.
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

/** The texts of Chromium's accessibility tree for H5P's editor frame, in order: what a screen reader gets. */
async function chromiumTexts(page: Page): Promise<string[]> {
  const cdp = await page.context().newCDPSession(page);
  const { frameTree } = await cdp.send('Page.getFrameTree');
  // WHY: H5P writes its frame with document.write, so the frame takes the page's address; it is the page's one frame.
  const frameId = frameTree.childFrames?.[0]?.frame.id;
  if (!frameId) throw new Error('the editor page has no frame');
  const { nodes } = await cdp.send('Accessibility.getFullAXTree', { frameId });
  await cdp.detach();
  return nodes
    .filter((node) => node.role?.value === 'StaticText')
    .map((node) => String(node.name?.value ?? '').trim());
}

/** What a message box shows and how it is marked: its text, the drawn prefix, what Chromium exposes, its lang. */
async function messageOf(page: Page, box: Locator) {
  const message = box.locator('p').first();
  await message.waitFor({ timeout: 30_000 });
  const text = (await message.textContent()) ?? '';
  const texts = await chromiumTexts(page);
  const at = texts.indexOf(text);
  return {
    text,
    drawn: await message.evaluate((p) => getComputedStyle(p, '::before').content),
    exposed: texts.slice(Math.max(at - 1, 0), at + 1),
    lang: await box.getAttribute('lang'),
  };
}

/** The lines the theme's status region holds, once it holds `expected`. */
async function saidOnce(editor: Frame, expected: string): Promise<string[]> {
  const region = editor.locator('.hvl-editor-announcer[role="status"]');
  await expect.poll(() => region.textContent(), { timeout: 30_000 }).toContain(expected);
  return region.locator('p').allTextContents();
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
      it('[UD-013] an empty title shows «✗ Feil:», exposed as «Feil:», said once, and the field is valid again once filled in', async () => {
        // Arrange
        const page = await browser().newPage();
        const editor = await openEditor(page, 'nn');
        // Act
        const box = await emptyTitle(editor);
        const shown = await messageOf(page, box);
        const said = await saidOnce(editor, shown.text);
        await editor.locator('.field-name-extraTitle input').fill('Læringsdesign i tre fasar');
        await editor.locator('.field-name-extraTitle input').press('Tab');
        // Assert
        expect(shown.text).toContain('påkravd');
        expect(shown.drawn).toBe('"✗ Feil:" / "Feil:"');
        expect(shown.exposed).toEqual(['Feil:', shown.text]);
        expect(said).toEqual([`Feil: ${shown.text}`]);
        expect([shown.lang, await box.getAttribute('aria-live')]).toEqual(['nn', null]);
        await expect.poll(() => box.evaluate((b) => b.children.length)).toBe(0);
        expect(await editor.locator('.field-name-extraTitle input.error').count()).toBe(0);
        await page.close();
      }, 90_000);

      it('[UD-013] a refused SVG upload shows «✗ Feil:», and H5P checking the title again says nothing new', async () => {
        // Arrange
        const page = await browser().newPage();
        const editor = await openEditor(page, 'nn');
        const title = await messageOf(page, await emptyTitle(editor));
        await saidOnce(editor, title.text);
        await editor.evaluate(() => {
          const region = document.querySelector('.hvl-editor-announcer');
          const count = { said: 0 };
          Object.assign(window, { hvlSaid: count });
          new MutationObserver((records) => {
            count.said += records.filter((record) => record.addedNodes.length > 0).length;
          }).observe(region as Node, { childList: true });
        });
        const image = editor.locator('.field-name-image').first();
        // Act: H5P checks the title again (same message), then the upload is refused
        await editor.locator('.field-name-extraTitle input').dispatchEvent('change');
        const [chooser] = await Promise.all([
          page.waitForEvent('filechooser'),
          image.locator('a.thumbnail').click(),
        ]);
        await chooser.setFiles({ name: 'diagram.svg', mimeType: 'image/svg+xml', buffer: SVG });
        // WHY: the field's own box is its last child; the copyright dialog before it has boxes of its own.
        const shown = await messageOf(page, image.locator(':scope > .h5p-errors'));
        const said = await saidOnce(editor, shown.text);
        // Assert
        expect(shown.text).toContain('SVG-filer kan ikkje lastast opp');
        expect(shown.drawn).toBe('"✗ Feil:" / "Feil:"');
        expect(shown.exposed).toEqual(['Feil:', shown.text]);
        expect(said).toEqual([`Feil: ${shown.text}`]);
        expect(
          await editor.evaluate(() => (window as unknown as { hvlSaid: { said: number } }).hvlSaid.said),
        ).toBe(1);
        await page.close();
      }, 90_000);

      it('[UD-010] with an English interface, the box says «✗ Error:» and carries lang en in an nn activity', async () => {
        // Arrange
        const page = await browser().newPage();
        const editor = await openEditor(page, 'en');
        // Act
        const shown = await messageOf(page, await emptyTitle(editor));
        const said = await saidOnce(editor, shown.text);
        const frameLang = await editor.evaluate(() => document.documentElement.lang);
        // Assert
        expect(frameLang).toBe('nn');
        expect(shown.drawn).toBe('"✗ Error:" / "Error:"');
        expect(shown.exposed).toEqual(['Error:', shown.text]);
        expect(said).toEqual([`Error: ${shown.text}`]);
        expect(shown.lang).toBe('en');
        await page.close();
      }, 90_000);
    });
  });
});
