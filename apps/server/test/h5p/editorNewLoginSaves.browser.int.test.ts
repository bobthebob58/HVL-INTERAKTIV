/**
 * Browser test of the saves that carry more than the form (D-249), on the whole server with the real editor: after a new
 * login of the same person the first save of a new activity makes one activity, and the answer to a question at a save and
 * «Lagre som ny versjon» (Save as a new version) go through, each sent again at most once. Without a login the same two
 * say that nothing is saved. What a refused save says stays on the page when a content type that was refused too comes
 * after the login (./render/editorStatusScript.test.ts has the other orders). H5P's own requests: ./editorNewLogin.browser.int.test.ts.
 *
 * Spec: AUTH-003, PROD-013, H5P-006
 */
import type { Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t } from '../../src/i18n/translate.js';
import { saveOutdatedMessages } from '../../src/learningDesign/safeEditing/saveOutdatedMessages.js';
import { builtEditor } from '../learningDesign/patterns/skeletonCreationSettling.js';
import {
  openSafeEditingBench,
  type SafeEditingBench,
} from '../learningDesign/safeEditing/safeEditingBench.js';
import { describeWithBrowser } from '../support/browser.js';
import { SLOW } from '../support/columnForm.js';
import { addRow, blanksFields, chooseType } from '../support/columnPieces.js';
import { endSession, recordSaves, showAgain, signInInNewTab } from '../support/newLogin.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { AUTHOR_KEY } from '../support/runFeideAuthor.js';
import { describeWithServices } from '../support/services.js';

const TEXTS = saveOutdatedMessages('nn', false);
const SAVE = '#hvl-editor-save:enabled';
const says = (page: Page, text: string) =>
  expect.poll(() => page.locator('#hvl-editor-status').textContent(), { timeout: SLOW }).toBe(text);

describeWithServices('[AUTH-003] the editor’s saves after a new login', () => {
  describeWithRealPackages('[AUTH-003] with the real content types', () => {
    let bench: SafeEditingBench;
    beforeAll(async () => {
      bench = await openSafeEditingBench();
    }, 240_000);
    afterAll(() => bench?.close());

    describeWithBrowser('[AUTH-003] in Chromium', (browser) => {
      const open = async (path: string) => {
        const context = await browser().newContext();
        context.setDefaultTimeout(SLOW);
        await signInInNewTab(bench.tb, context, AUTHOR_KEY);
        const page = await context.newPage();
        await page.goto(`${bench.tb.toolUrl}${path}`);
        return { context, page, answered: recordSaves(page) };
      };
      /** A form that is older than the stored activity, with the question about it on screen. */
      const asked = async () => {
        const { id } = await bench.importExample('H5P.MultiChoice');
        const { context, page, answered } = await open(`/h5p/edit/${id}`);
        const form = await builtEditor(page);
        await form.locator('.field-name-extraTitle input').first().fill('Mi utgåve');
        await bench.tb.db.h5PContent.update({ where: { id }, data: { title: 'Lagra i ei anna fane' } });
        await page.locator(SAVE).press('Enter');
        await page.locator('#hvl-save-outdated[open]').waitFor();
        const choose = (name: string) => page.getByRole('button', { name, exact: true }).click();
        return { id, context, page, answered, choose };
      };

      it('[AUTH-003] the first save of a new activity makes one activity', async () => {
        // Arrange
        const { context, page, answered } = await open('/h5p/new');
        const form = page.frameLocator('iframe.h5p-editor-iframe');
        await form.locator('#h5p-multichoice').press('Space');
        const title = `Ny etter innlogging ${Date.now()}`;
        await form.locator('.field-name-extraTitle input').first().fill(title);
        // WHY: a content type that is still on its way after the new login would bring the new token before the save does.
        await builtEditor(page);
        await endSession(bench.tb, context);
        await signInInNewTab(bench.tb, context, AUTHOR_KEY);
        // Act
        await page.locator(SAVE).press('Enter');
        // Assert
        await says(page, t('page.editor.saved'));
        expect(answered.map(({ method, status }) => `${method} ${status}`)).toEqual([
          'POST 401',
          'GET 200',
          'POST 201',
        ]);
        expect(await bench.tb.db.h5PContent.count({ where: { title } })).toBe(1);
        await context.close();
      }, 400_000);

      it('[PROD-013] the author’s answer to a question goes with the save that is sent again', async () => {
        // Arrange
        const { id, context, page, answered, choose } = await asked();
        await endSession(bench.tb, context);
        await signInInNewTab(bench.tb, context, AUTHOR_KEY);
        // Act
        await choose(TEXTS.saveAnyway);
        // Assert
        await says(page, TEXTS.savedAnyway);
        expect(answered.map(({ status }) => status)).toEqual([409, 401, 200, 200]);
        const { title } = await bench.tb.db.h5PContent.findUniqueOrThrow({ where: { id } });
        expect(title).toBe('Mi utgåve');
        await context.close();
      }, 400_000);

      it('[PROD-013] «Lagre som ny versjon» says that nothing is saved without a login, and makes one copy after it', async () => {
        // Arrange
        const { id, context, page, answered, choose } = await asked();
        const copies = () => bench.tb.db.h5PContent.count({ where: { sourceContentId: id } });
        const link = page.getByRole('link', { name: t('page.editor.signIn'), exact: true });
        await endSession(bench.tb, context);
        // Act
        await choose(TEXTS.saveAsCopy ?? '');
        await says(page, t('page.editor.signedOut'));
        const whileOut = [await link.count(), await copies()];
        await signInInNewTab(bench.tb, context, AUTHOR_KEY);
        await page.locator(SAVE).press('Enter');
        await page.locator('#hvl-save-outdated[open]').waitFor();
        await choose(TEXTS.saveAsCopy ?? '');
        // Assert
        await says(page, TEXTS.savedAsCopy ?? '');
        expect(whileOut).toEqual([1, 0]);
        expect([await copies(), await link.count()]).toEqual([1, 0]);
        expect(answered.map(({ status }) => status)).toEqual([409, 401, 401, 200, 409, 201]);
        await context.close();
      }, 400_000);

      it.each(['before', 'after'])(
        '[UD-013] what a refused save says stays when a piece refused %s it is filled in after the login',
        async (order) => {
          // Arrange
          const { id } = await bench.importExample('H5P.Column');
          const { context, page, answered } = await open(`/h5p/edit/${id}`);
          const form = await builtEditor(page);
          const link = page.getByRole('link', { name: t('page.editor.signIn'), exact: true });
          const piece = async () => {
            const refused = page.waitForResponse((r) => r.url().includes('machineName=H5P.Blanks'));
            await chooseType(await addRow(form), 'H5P.Blanks');
            await (await refused).finished();
            await says(page, t('page.editor.signedOut'));
          };
          const save = async () => {
            const before = answered.length;
            await page.locator(SAVE).press('Enter');
            await expect.poll(() => answered.length, { timeout: SLOW }).toBeGreaterThan(before);
            await page.locator(SAVE).waitFor();
            await says(page, t('page.editor.signedOut'));
          };
          await endSession(bench.tb, context);
          // Act
          for (const step of order === 'before' ? [piece, save] : [save, piece]) await step();
          await signInInNewTab(bench.tb, context, AUTHOR_KEY);
          await showAgain(page);
          await blanksFields(form).first().waitFor();
          // Assert
          const said = await page.locator('#hvl-editor-status').textContent();
          expect([said, await link.count()]).toEqual([t('page.editor.signedOut'), 1]);
          await context.close();
        },
        400_000,
      );
    });
  });
});
