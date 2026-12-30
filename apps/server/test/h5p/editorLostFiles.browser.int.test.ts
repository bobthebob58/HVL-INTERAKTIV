/**
 * Browser test of the editor page after a save whose form names a file that no longer exists, in H5P's real editor.
 * The page says «Lagra.» and how many files are gone, lists the pieces with an icon and a word, takes no focus, and the
 * next Tab is «Gå til feltet», which reaches the picture. A new file and one more save empty the list. After the first
 * save of a new activity the page around is told only when the author goes on, also when a later save fails. A save
 * that is answered while the focus stands in the list does not lose the focus. The save choice: ../learningDesign/safeEditing/saveChoiceLostFiles.browser.int.test.ts. A new version that was not made:
 * ../learningDesign/safeEditing/saveAsCopyLostFile.browser.int.test.ts.
 *
 * Spec: H5P-006, UD-003, UD-006, UD-013
 */
import { join } from 'node:path';
import type { Page, Route } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t } from '../../src/i18n/translate.js';
import { builtEditor } from '../learningDesign/patterns/skeletonCreationSettling.js';
import { describeWithBrowser } from '../support/browser.js';
import { chooseNewPicture, pressSave, SLOW } from '../support/columnForm.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

const STATUS = '#hvl-editor-status';
const LIST = '#hvl-editor-lost';
const told = (count: number) => `${t('page.editor.saved')} ${t('page.lostFiles.saved', { count })}`;
const AROUND = `<script>heard=[];addEventListener('message',(e)=>heard.push(e.data))</script>
<iframe src="/h5p/new" width="1200" height="900"></iframe>`;
const LINE = '⚠ Manglar: Biletfil i Bilete «Bryggen»';
/** The addresses of a save, of a new activity and of a stored one. */
const SAVES = /\/h5p\/content(\/[^/]+)?$/;
/** The picture field of a new activity, whose upload no longer exists. */
const GONE_PICTURE = {
  type: {
    library: 'H5P.Image 1.1',
    metadata: { title: 'Bryggen' },
    params: { file: { path: 'images/borte.png#tmp', mime: 'image/png' }, alt: 'Bryggen' },
  },
};

describeWithServices('the editor page and a file that is gone', () => {
  describeWithRealPackages('[H5P-006] in the real editor', () => {
    let tb: HttpTestbed;
    let author: TestActor;
    let base: string;
    beforeAll(async () => {
      tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      author = await tb.actor('author', { locale: 'nn' });
      base = await listenOnLoopback(tb.app);
    }, 180_000);
    afterAll(async () => {
      await closeLoopbackServers();
      await tb?.close();
    });

    describeWithBrowser('[UD-013] in Chromium', (browser) => {
      const pageOf = async (): Promise<Page> => {
        const [name, value] = author.header;
        const context = await browser().newContext({ extraHTTPHeaders: { [name]: value } });
        context.setDefaultTimeout(SLOW);
        return context.newPage();
      };

      it('[H5P-006] names the piece after «Lagra.», reaches its field, and is quiet once the file is there', async () => {
        // Arrange: the form is open while the picture it names is deleted
        const contentId = await tb.importPackage(author, join(REAL_PACKAGES_DIR, 'H5P.Column.h5p'));
        const page = await pageOf();
        await page.goto(`${base}/h5p/edit/${contentId}`);
        const form = await builtEditor(page);
        const where = { contentId, filename: { startsWith: 'images/' } };
        await tb.db.h5PContentFile.deleteMany({ where });
        // Act
        await page.locator('#hvl-editor-save:enabled').press('Enter');
        await expect.poll(() => page.textContent(STATUS), { timeout: SLOW }).toBe(told(1));
        // Assert
        const inList = () => Boolean(document.activeElement?.closest('#hvl-editor-lost'));
        const taken = await page.evaluate(inList);
        await page.keyboard.press('Tab');
        expect([taken, await page.evaluate(inList)]).toEqual([false, true]);
        const [line, ...more] = await page.locator(`${LIST} li p`).allTextContents();
        expect([line, more]).toEqual([
          expect.stringMatching(/^⚠ Manglar: Biletfil i Bilete.* \(del 2\)$/),
          [],
        ]);
        await page.locator(`${LIST} li button`).click();
        const inPictureField = () => Boolean(document.activeElement?.closest('.field.image'));
        await expect.poll(() => form.evaluate(inPictureField), { timeout: SLOW }).toBe(true);
        await chooseNewPicture(page, form);
        await pressSave(page);
        expect(await page.isVisible(LIST)).toBe(false);
        await page.context().close();
      }, 400_000);

      /** A page around, as «Ny aktivitet» is, and a new Multiple Choice whose picture is gone at every save. */
      const newWithGonePicture = async () => {
        const page = await pageOf();
        await page.route(`${base}/around`, (route) =>
          route.fulfill({ contentType: 'text/html', body: AROUND }),
        );
        await page.route(SAVES, (route) => {
          const body = route.request().postDataJSON() as { params: { params: object } };
          Object.assign(body.params.params, { media: GONE_PICTURE });
          return route.continue({ postData: JSON.stringify(body) });
        });
        await page.goto(`${base}/around`);
        const editor = page.frameLocator('iframe');
        const hub = editor.frameLocator('iframe.h5p-editor-iframe');
        await hub.locator('#h5p-multichoice').press('Space');
        const title = hub.locator('.field-name-extraTitle input').first();
        await title.fill('Ny aktivitet');
        await title.dispatchEvent('change');
        const saved = () =>
          page.evaluate(() =>
            (window as unknown as { heard: { type?: string }[] }).heard.filter(
              (one) => one?.type === 'hvli:content-saved',
            ),
          );
        const save = () => editor.locator('#hvl-editor-save:enabled').press('Enter');
        const goOn = editor.getByRole('button', { name: t('page.lostFiles.goOn') });
        const withoutPicture = () => page.unroute(SAVES);
        return { page, editor, saved, save, goOn, withoutPicture };
      };

      it('[H5P-006] keeps the list of a new activity until the author goes on', async () => {
        // Arrange
        const { page, editor, saved, save, goOn } = await newWithGonePicture();
        // Act
        await save();
        await goOn.waitFor();
        const before = await saved();
        await goOn.click();
        // Assert
        await expect.poll(async () => (await saved()).length).toBe(1);
        expect(before).toEqual([]);
        expect(await editor.locator(`${LIST} li p`).allTextContents()).toEqual([LINE]);
        await page.context().close();
      }, 400_000);

      it('[H5P-006] [UD-013] keeps the list and the way on when the next save fails, and shows one list after the next', async () => {
        // Arrange
        const { page, editor, saved, save, goOn } = await newWithGonePicture();
        const said = (text: string) =>
          expect.poll(() => editor.locator(STATUS).textContent(), { timeout: SLOW }).toBe(text);
        const shown = async () => ({
          text: await editor.locator(`${LIST} :is(h2, h2 + p, li p):visible`).allTextContents(),
          ids: await editor.locator('[id^="hvl-editor-lost-"]').count(),
          goOn: await goOn.count(),
        });
        const [heading, body] = [t('page.lostFiles.heading'), t('page.lostFiles.body')];
        await save();
        await said(told(1));
        const first = await shown();
        // Act: a save that fails, and then one that is stored with the file still missing
        const failing = (route: Route) => route.fulfill({ status: 500, json: {} });
        await page.route(/\/h5p\/content\/[^/]+$/, failing);
        await save();
        await said(t('page.editor.saveFailed'));
        const failed = await shown();
        await page.unroute(/\/h5p\/content\/[^/]+$/, failing);
        await save();
        await said(told(1));
        const last = await shown();
        const before = await saved();
        await goOn.click();
        // Assert: after the failure nothing says that everything else is saved
        expect(first).toEqual({ text: [heading, body, LINE], ids: 1, goOn: 1 });
        expect(failed).toEqual({ text: [heading, LINE], ids: 1, goOn: 1 });
        expect([last, before]).toEqual([first, []]);
        await expect.poll(async () => (await saved()).length).toBe(1);
        await page.context().close();
      }, 400_000);

      it('[H5P-006] [UD-006] keeps the focus when a save is answered while it stands in the list', async () => {
        // Arrange: a save goes on its way only when the focus stands on the way on
        const { page, editor, save, goOn, withoutPicture } = await newWithGonePicture();
        await save();
        await goOn.waitFor();
        const inFocus = () =>
          editor.locator('body').evaluate(() => document.activeElement?.textContent?.trim());
        const answeredInFocus = async () => {
          let release = () => {};
          const held = new Promise<void>((resolve) => (release = resolve));
          await page.route(SAVES, (route) => held.then(() => route.fallback()), { times: 1 });
          await save();
          await goOn.focus();
          release();
          await editor.locator('#hvl-editor-save:enabled').waitFor();
          return inFocus();
        };
        // Act
        const stillGone = await answeredInFocus();
        await withoutPicture();
        const allThere = await answeredInFocus();
        // Assert
        expect(stillGone).toBe(t('page.lostFiles.goOn'));
        expect(allThere).toBe(t('page.editor.save'));
        await page.context().close();
      }, 400_000);
    });
  });
});
