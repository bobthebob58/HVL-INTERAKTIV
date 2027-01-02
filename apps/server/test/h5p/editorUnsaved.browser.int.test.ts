/**
 * Browser test of the question before a page with unsaved work is left (D-248), in H5P's real editor: after typing, and
 * after a change made by clicks alone, the browser asks at a reload and when the tab is closed, and «no» keeps the text.
 * It is silent after a stored save. It asks after a save that was refused or never reached the server, and for what was
 * typed while a save ran. Reading the form shows no error the person has not asked for and takes no typed letter away.
 * The saves that open another page: ./editorUnsavedNewPage.browser.int.test.ts.
 *
 * Spec: UD-006, H5P-006, PROD-003
 */
import { join } from 'node:path';
import type { Frame, Page, Route } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t } from '../../src/i18n/translate.js';
import { builtEditor } from '../learningDesign/patterns/skeletonCreationSettling.js';
import { addOption } from '../learningDesign/safeEditing/saveChoiceBench.js';
import { describeWithBrowser } from '../support/browser.js';
import { SLOW } from '../support/columnForm.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { closeTab, leave, reload } from '../support/leavingPage.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

/** The address of a save. */
const SAVE = /\/h5p\/content\/[^/]+$/;
const titleIn = (form: Frame) => form.locator('.field-name-extraTitle input').first();
const says = (page: Page, text: string) =>
  expect.poll(() => page.textContent('#hvl-editor-status'), { timeout: SLOW }).toBe(text);
const pressSave = (page: Page) => page.locator('#hvl-editor-save:enabled').press('Enter');

describeWithServices('[UD-006] leaving the editor', () => {
  describeWithRealPackages('[UD-006] with unsaved work in a Multiple Choice', () => {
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
    }, 120_000);

    describeWithBrowser('[UD-006] in Chromium', (browser) => {
      /** The editor of a new copy of the example, with its form built. */
      const opened = async () => {
        const contentId = await tb.importPackage(author, join(REAL_PACKAGES_DIR, 'H5P.MultiChoice.h5p'));
        const [name, value] = author.header;
        const context = await browser().newContext({ extraHTTPHeaders: { [name]: value } });
        context.setDefaultTimeout(SLOW);
        const page = await context.newPage();
        await page.goto(`${base}/h5p/edit/${contentId}`);
        return { page, form: await builtEditor(page), contentId };
      };

      it('[UD-006] asks at a reload and when the tab is closed, and «no» keeps what was typed', async () => {
        // Arrange
        const { page, form } = await opened();
        const title = titleIn(form);
        await title.fill('Lang tittel, ulagra');
        // Act
        const outcomes = [await leave(page, reload(page)), await leave(page, closeTab(page))];
        const kept = await title.inputValue();
        const closed = await leave(page, closeTab(page), true);
        // Assert
        expect([...outcomes, closed]).toEqual(['asked', 'asked', 'asked']);
        expect(kept).toBe('Lang tittel, ulagra');
      }, 400_000);

      it('[UD-006] asks after a change made by clicks alone, and is silent once it is stored', async () => {
        // Arrange
        const { page, form, contentId } = await opened();
        const options = await addOption(form);
        // Act
        const before = await leave(page, reload(page));
        await pressSave(page);
        await says(page, t('page.editor.saved'));
        const after = await leave(page, reload(page));
        // Assert
        expect([before, after]).toEqual(['asked', 'left']);
        const { params } = await tb.db.h5PContent.findUniqueOrThrow({ where: { id: contentId } });
        expect((params as { answers: unknown[] }).answers).toHaveLength(options);
        await page.context().close();
      }, 400_000);

      it.each<[string, string, (route: Route) => Promise<void>]>([
        ['a refused save', 'Nei.', (route) => refuse(route)],
        ['a save that never arrived', t('page.editor.saveFailed'), (route) => route.abort()],
      ])(
        '[UD-006] still asks after %s, and no more once the next one is stored',
        async (_what, why, answer) => {
          // Arrange
          const { page, form } = await opened();
          await titleIn(form).fill('Ikkje lagra enno');
          await page.route(SAVE, answer);
          // Act
          await pressSave(page);
          await says(page, why);
          const refused = await leave(page, reload(page));
          await page.unroute(SAVE);
          await pressSave(page);
          await says(page, t('page.editor.saved'));
          // Assert
          expect([refused, await leave(page, reload(page))]).toEqual(['asked', 'left']);
          await page.context().close();
        },
        400_000,
      );

      it('[UD-006] asks while a save runs, and afterwards for what was typed meanwhile', async () => {
        // Arrange: the server's answer waits until the test lets it through
        const { page, form } = await opened();
        const title = titleIn(form);
        await title.fill('Først');
        let letThrough = (): void => undefined;
        const held = new Promise<void>((resolve) => (letThrough = resolve));
        await page.route(SAVE, (route) => held.then(() => route.continue()));
        // Act
        await pressSave(page);
        await says(page, t('page.editor.saving'));
        const during = await leave(page, reload(page));
        await title.fill('Etterpå');
        letThrough();
        await says(page, t('page.editor.saved'));
        const after = await leave(page, reload(page));
        // Assert
        expect([during, after, await title.inputValue()]).toEqual(['asked', 'asked', 'Etterpå']);
        await page.context().close();
      }, 400_000);

      it('[UD-006] the first click or key in a field for formatted text loses no letter', async () => {
        // Arrange: in the second form «Gå til feltet» has opened the field, so a key is the person's first act
        const clicked = await opened();
        const reached = await opened();
        const question = (form: Frame) => form.locator('.field-name-question .ckeditor').first();
        const inField = (form: Frame) => form.locator('.field-name-question .ck-editor__editable').first();
        const ready = (form: Frame) =>
          form.evaluate(() => Boolean(document.activeElement?.closest('.ck-editor__editable')));
        // Act
        await question(clicked.form).click();
        await expect.poll(() => ready(clicked.form), { timeout: SLOW }).toBe(true);
        await clicked.page.keyboard.type('Abc');
        await reached.page.evaluate(() =>
          window.postMessage({ type: 'hvli:go-to-field', path: 'question' }, '*'),
        );
        await expect.poll(() => ready(reached.form), { timeout: SLOW }).toBe(true);
        await reached.page.keyboard.type('Abc');
        // Assert
        expect(await inField(clicked.form).textContent()).toContain('Abc');
        expect(await inField(reached.form).textContent()).toContain('Abc');
        expect([
          await leave(clicked.page, reload(clicked.page)),
          await leave(reached.page, reload(reached.page)),
        ]).toEqual(['asked', 'asked']);
        await clicked.page.context().close();
        await reached.page.context().close();
      }, 400_000);
    });
  });
});

/** A refusal that gives its reason. */
const refuse = (route: Route): Promise<void> =>
  route.fulfill({
    status: 403,
    json: { success: false, errorCode: 'hvl:edit-not-allowed', message: 'Nei.' },
  });
