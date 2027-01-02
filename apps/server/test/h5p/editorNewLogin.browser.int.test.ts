/**
 * Browser test of H5P's own requests from a form that was open while the login ended (D-249), on the whole server with the
 * real editor: when the tab is shown again after the same person has signed in in another one, an uploaded picture and a
 * new piece work without «Lagre» (Save) first, and a content type that was refused meanwhile, in a piece or as a new
 * activity's own, opens by itself. The page says why it is missing until it asks for it again. An upload from a tab that was
 * not shown anew is refused with advice that keeps the work. A piece in which the author has chosen again:
 * ./editorNewestChoice.browser.int.test.ts. The saves: ./editorNewLoginSaves.browser.int.test.ts and
 * ./editorNewLoginUpgrade.browser.int.test.ts.
 *
 * Spec: AUTH-003, H5P-007
 */
import type { Frame, Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t } from '../../src/i18n/translate.js';
import { builtEditor } from '../learningDesign/patterns/skeletonCreationSettling.js';
import {
  openSafeEditingBench,
  type SafeEditingBench,
} from '../learningDesign/safeEditing/safeEditingBench.js';
import { describeWithBrowser } from '../support/browser.js';
import { chooseNewPicture, pressSave, SLOW } from '../support/columnForm.js';
import { addRow, blanksFields, chooseType, holdType } from '../support/columnPieces.js';
import { endSession, showAgain, signInInNewTab } from '../support/newLogin.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { AUTHOR_KEY } from '../support/runFeideAuthor.js';
import { describeWithServices } from '../support/services.js';
import { PNG_1X1 } from '../support/uploadFixtures.js';

/** A content type the example «Kolonne» does not have, so H5P asks the server for it. */
const NEW_TYPE = 'H5P.Blanks';
const addPiece = async (form: Frame) => chooseType(await addRow(form), NEW_TYPE);

/** The picture files an activity's parameters name. */
const picturesIn = (params: unknown) =>
  [...JSON.stringify(params).matchAll(/"path":"(images\/[^"]+)"/g)].map(([, path]) => path);

describeWithServices('[AUTH-003] H5P’s own requests after a new login', () => {
  describeWithRealPackages('[H5P-007] in a «Kolonne»', () => {
    let bench: SafeEditingBench;
    beforeAll(async () => {
      bench = await openSafeEditingBench();
    }, 240_000);
    afterAll(() => bench?.close());

    describeWithBrowser('[H5P-007] in Chromium', (browser) => {
      const openColumn = async () => {
        const { id, params } = await bench.importExample('H5P.Column');
        const pictures = picturesIn(params);
        const context = await browser().newContext();
        context.setDefaultTimeout(SLOW);
        await signInInNewTab(bench.tb, context, AUTHOR_KEY);
        const page = await context.newPage();
        await page.goto(`${bench.tb.toolUrl}/h5p/edit/${id}`);
        return { id, pictures, context, page, form: await builtEditor(page) };
      };

      it('[H5P-007] an uploaded picture and a new piece work once the tab is shown again, and the page is silent', async () => {
        // Arrange
        const { id, pictures, context, page, form } = await openColumn();
        await endSession(bench.tb, context);
        await signInInNewTab(bench.tb, context, AUTHOR_KEY);
        // Act
        await showAgain(page);
        const said = await page.locator('#hvl-editor-status').textContent();
        await chooseNewPicture(page, form);
        await addPiece(form);
        await blanksFields(form).first().waitFor();
        await builtEditor(page);
        await pressSave(page);
        // Assert
        expect(said).toBe('');
        const { params } = await bench.stored(id);
        expect(JSON.stringify(params)).toContain(NEW_TYPE);
        expect([pictures.length, picturesIn(params).length]).toEqual([1, 1]);
        expect(picturesIn(params)).not.toEqual(pictures);
        await context.close();
      }, 400_000);

      const status = (page: Page) => page.locator('#hvl-editor-status');
      const signIn = (page: Page) =>
        page.getByRole('link', { name: t('page.editor.signIn'), exact: true }).count();

      it('[H5P-007] a piece chosen while the person was signed out says so, and is filled in after the new login', async () => {
        // Arrange
        const { id, context, page, form } = await openColumn();
        await endSession(bench.tb, context);
        // Act
        await addPiece(form);
        await expect
          .poll(() => status(page).textContent(), { timeout: SLOW })
          .toBe(t('page.editor.signedOut'));
        const whileOut = [await signIn(page), await blanksFields(form).count()];
        const comes = await holdType(page, NEW_TYPE);
        await signInInNewTab(bench.tb, context, AUTHOR_KEY);
        await showAgain(page);
        await expect.poll(() => status(page).textContent(), { timeout: SLOW }).toBe('');
        const onItsWay = [await signIn(page), await blanksFields(form).count()];
        await comes();
        await blanksFields(form).first().waitFor();
        await builtEditor(page);
        await pressSave(page);
        // Assert
        expect([whileOut, onItsWay]).toEqual([
          [1, 0],
          [0, 0],
        ]);
        expect(JSON.stringify((await bench.stored(id)).params)).toContain(NEW_TYPE);
        await context.close();
      }, 400_000);

      it('[H5P-007] a piece is filled in also when its refusal arrives after the page has the new token', async () => {
        // Arrange: the session's answer comes before the refusal of the request that was sent first
        const { context, page, form } = await openColumn();
        await endSession(bench.tb, context);
        await signInInNewTab(bench.tb, context, AUTHOR_KEY);
        let answered: () => void = () => undefined;
        const renewed = new Promise<void>((resolve) => (answered = resolve));
        await page.route(/action=libraries.*machineName=/, async (route) => {
          const response = await route.fetch();
          if (!response.ok()) await renewed;
          await route.fulfill({ response });
        });
        // Act
        const refused = page.waitForRequest((r) => r.url().includes(`machineName=${NEW_TYPE}`));
        await addPiece(form);
        await refused;
        await showAgain(page);
        answered();
        // Assert
        await blanksFields(form).first().waitFor();
        expect([await blanksFields(form).count(), await status(page).textContent()]).toEqual([1, '']);
        await context.close();
      }, 400_000);

      it('[UD-013] an upload that is refused for the old token says to save first, which helps', async () => {
        // Arrange: two windows side by side, so the page is not told that it is shown again
        const { context, page, form } = await openColumn();
        await endSession(bench.tb, context);
        await signInInNewTab(bench.tb, context, AUTHOR_KEY);
        const field = form.locator('.field.image').first();
        const [chooser] = await Promise.all([
          page.waitForEvent('filechooser'),
          field.locator('a.thumbnail').click(),
        ]);
        // Act
        await chooser.setFiles({ name: 'eige.png', mimeType: 'image/png', buffer: PNG_1X1 });
        const said = await field.getByText(/^Økta di kunne ikkje stadfestast/).textContent();
        await pressSave(page);
        // Assert
        expect(said).toBe(t('error.csrfInvalidInEditor'));
        await chooseNewPicture(page, form);
        await context.close();
      }, 400_000);

      it('[H5P-007] a new activity’s content type chosen while signed out says so, and opens after the new login', async () => {
        // Arrange
        const context = await browser().newContext();
        context.setDefaultTimeout(SLOW);
        await signInInNewTab(bench.tb, context, AUTHOR_KEY);
        const page = await context.newPage();
        await page.goto(`${bench.tb.toolUrl}/h5p/new`);
        const choice = page.frameLocator('iframe.h5p-editor-iframe').locator('#h5p-multichoice');
        await choice.waitFor();
        await endSession(bench.tb, context);
        // Act
        await choice.press('Space');
        await expect
          .poll(() => status(page).textContent(), { timeout: SLOW })
          .toBe(t('page.editor.signedOut'));
        const whileOut = await signIn(page);
        await signInInNewTab(bench.tb, context, AUTHOR_KEY);
        await showAgain(page);
        await page.locator('#hvl-editor-save:enabled').waitFor();
        // Assert
        expect([whileOut, await signIn(page), await status(page).textContent()]).toEqual([1, 0, '']);
        await context.close();
      }, 400_000);
    });
  });
});
