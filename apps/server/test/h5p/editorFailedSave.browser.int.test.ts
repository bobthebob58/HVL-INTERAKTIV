/**
 * Browser test of a save that fails while its picture is copied, in the real H5P editor with a real ImageHotspots
 * activity (D-230): the page says so in the author's language, the form keeps what was written and chosen, and a second
 * press on «Lagre» stores it with its picture.
 *
 * Spec: H5P-006, UD-013
 */
import { join } from 'node:path';
import type { Frame, Page } from 'playwright-core';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { t } from '../../src/i18n/translate.js';
import { builtEditor } from '../learningDesign/patterns/skeletonCreationSettling.js';
import { describeWithBrowser } from '../support/browser.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';
import { refused, storageFaults, type StorageFaults } from '../support/storageFaults.js';
import { PNG_1X1 } from '../support/uploadFixtures.js';

const NEW_TITLE = 'Tre fasar på nytt';
const STATUS = '#hvl-editor-status';
/** How long the page may take on a slow line; the editor asks for hundreds of files. */
const SLOW = 120_000;

describeWithServices('the editor page and a save that fails', () => {
  describeWithRealPackages('[H5P-006] in the real editor', () => {
    let tb: HttpTestbed;
    let faults: StorageFaults;
    let author: TestActor;
    let base: string;
    let id: string;
    beforeAll(async () => {
      tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      faults = storageFaults(tb.runtime.editor);
      author = await tb.actor('author');
      id = await tb.importPackage(author, join(REAL_PACKAGES_DIR, 'H5P.ImageHotspots.h5p'));
      base = await listenOnLoopback(tb.app);
    }, 180_000);
    afterEach(() => faults?.heal());
    afterAll(async () => {
      await closeLoopbackServers();
      await tb?.close();
    });

    /** Opens the activity, writes another title and chooses another picture. */
    async function editedForm(page: Page): Promise<Frame> {
      await page.setExtraHTTPHeaders({ [author.header[0]]: author.header[1] });
      await page.goto(`${base}/h5p/edit/${id}`, { timeout: SLOW });
      const frame = await (await page.waitForSelector('iframe.h5p-editor-iframe')).contentFrame();
      await frame?.locator('.field-name-extraTitle input').waitFor({ timeout: SLOW });
      const editor = await builtEditor(page);
      await editor.locator('.field-name-extraTitle input').fill(NEW_TITLE);
      await editor.locator('.field-name-extraTitle input').press('Tab');
      const picture = editor.locator('.field-name-image a.thumbnail img').first();
      const old = await picture.getAttribute('src');
      const uploaded = page.waitForResponse(
        (r) => r.request().method() === 'POST' && r.url().includes('action=files'),
      );
      const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        editor.locator('.field-name-image a.thumbnail').first().click(),
      ]);
      await chooser.setFiles({ name: 'nytt.png', mimeType: 'image/png', buffer: PNG_1X1 });
      expect((await uploaded).status()).toBe(200);
      // WHY: the editor draws the picture anew when the upload has got its name.
      await expect.poll(() => picture.getAttribute('src'), { timeout: SLOW }).not.toBe(old);
      return editor;
    }
    /** Presses «Lagre»; gives the answer's status and what the page then says instead of that it is saving. */
    async function pressSave(page: Page): Promise<{ status: number; says: string | null }> {
      const answered = page.waitForResponse((r) => r.url().endsWith(`/h5p/content/${id}`), { timeout: SLOW });
      await page.click('#hvl-editor-save');
      const status = (await answered).status();
      const saving = t('page.editor.saving', {}, 'nn');
      await expect.poll(() => page.textContent(STATUS), { timeout: SLOW }).not.toBe(saving);
      return { status, says: await page.textContent(STATUS) };
    }
    const formOf = async (editor: Frame) => ({
      title: await editor.locator('.field-name-extraTitle input').inputValue(),
      picture: await editor.locator('.field-name-image a.thumbnail img').first().getAttribute('src'),
    });
    const stored = () => tb.db.h5PContent.findUniqueOrThrow({ where: { id }, include: { files: true } });

    describeWithBrowser('[UD-013] in Chromium', (browser) => {
      it('[H5P-006] keeps what was written and chosen, and a second «Lagre» stores it with its picture', async () => {
        // Arrange
        const page = await browser().newPage();
        const editor = await editedForm(page);
        const written = await formOf(editor);
        const before = await stored();
        const met = faults.at(({ name, key }) => name === 'PutObject' && key.startsWith('content/'), refused);
        // Act
        const first = await pressSave(page);
        const [kept, between] = [await formOf(editor), await stored()];
        faults.heal();
        const second = await pressSave(page);
        // Assert
        expect(first).toEqual({ status: 500, says: t('page.editor.saveFailed', {}, 'nn') });
        expect(second).toEqual({ status: 200, says: t('page.editor.saved', {}, 'nn') });
        expect(met()).toBe(1);
        expect(written.title).toBe(NEW_TITLE);
        expect(kept).toEqual(written);
        expect(between).toEqual(before);
        const { title, params, files } = await stored();
        const { path } = (params as { image: { path: string } }).image;
        expect(title).toBe(NEW_TITLE);
        expect(files.find(({ filename }) => filename === path)).toMatchObject({ size: PNG_1X1.length });
        await page.close();
      }, 400_000);
    });
  });
});
