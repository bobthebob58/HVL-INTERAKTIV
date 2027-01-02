/**
 * Browser test of an author who chooses again while a content type is on its way (D-249), on the whole server with the
 * real editor: the newest choice stands, with what is written in it, whenever the answers to the earlier ones come. That
 * holds for a type that was refused while the login had ended and comes after the new one, and on a slow line.
 * A piece nobody has touched since is filled in: ./editorNewLogin.browser.int.test.ts.
 *
 * Spec: AUTH-003, H5P-007, H5P-006
 */
import type { Locator, Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t } from '../../src/i18n/translate.js';
import { builtEditor } from '../learningDesign/patterns/skeletonCreationSettling.js';
import {
  openSafeEditingBench,
  type SafeEditingBench,
} from '../learningDesign/safeEditing/safeEditingBench.js';
import { describeWithBrowser } from '../support/browser.js';
import { copyPicture, pressSave, SLOW } from '../support/columnForm.js';
import { addRow, chooseType, holdType, writeText } from '../support/columnPieces.js';
import { endSession, showAgain, signInInNewTab } from '../support/newLogin.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { AUTHOR_KEY } from '../support/runFeideAuthor.js';
import { describeWithServices } from '../support/services.js';

const TEXT = 'Min lange tekst';
const [BLANKS, DRAG_TEXT, TEXT_TYPE] = ['H5P.Blanks', 'H5P.DragText', 'H5P.AdvancedText'];
type Column = { content: { content?: { library?: string; params?: object } }[] };
const saysSignedOut = (page: Page) =>
  expect
    .poll(() => page.locator('#hvl-editor-status').textContent(), { timeout: SLOW })
    .toBe(t('page.editor.signedOut'));

describeWithServices('[AUTH-003] the author’s newest choice of a content type', () => {
  describeWithRealPackages('[AUTH-003] in the real editor', () => {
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
        return { context, page };
      };
      /** A «Kolonne» with a new, empty row; `storedPiece` is what the last row is stored as. */
      const withNewRow = async () => {
        const { id } = await bench.importExample('H5P.Column');
        const { context, page } = await open(`/h5p/edit/${id}`);
        const form = await builtEditor(page);
        const storedPiece = async () => {
          const { content } = (await bench.stored(id)).params as Column;
          return JSON.stringify(content.at(-1)?.content ?? {});
        };
        return { context, page, form, storedPiece };
      };

      it('[AUTH-003] keeps what was written in another type after the first one was refused', async () => {
        // Arrange
        const { context, page, form, storedPiece } = await withNewRow();
        const row = await addRow(form);
        await endSession(bench.tb, context);
        await chooseType(row, BLANKS);
        await saysSignedOut(page);
        await chooseType(row, TEXT_TYPE);
        await writeText(row, TEXT);
        await signInInNewTab(bench.tb, context, AUTHOR_KEY);
        // Act
        const arrived = page.waitForResponse((r) => r.url().includes(`machineName=${BLANKS}`) && r.ok());
        await showAgain(page);
        await (await arrived).finished();
        await builtEditor(page);
        const shown = await row.textContent();
        await pressSave(page);
        // Assert
        expect(shown).toContain(TEXT);
        expect(await storedPiece()).toMatch(new RegExp(`${TEXT_TYPE}.*${TEXT}|${TEXT}.*${TEXT_TYPE}`));
        await context.close();
      }, 400_000);

      it.each([
        [BLANKS, DRAG_TEXT],
        [DRAG_TEXT, BLANKS],
      ])(
        '[AUTH-003] of two refused types stands when %s comes first and %s last',
        async (first, last) => {
          // Arrange
          const { context, page, form, storedPiece } = await withNewRow();
          const comes = { [first]: await holdType(page, first), [last]: await holdType(page, last) };
          const row = await addRow(form);
          await endSession(bench.tb, context);
          await chooseType(row, BLANKS);
          await saysSignedOut(page);
          await chooseType(row, DRAG_TEXT);
          await signInInNewTab(bench.tb, context, AUTHOR_KEY);
          await showAgain(page);
          // Act
          await comes[first]?.();
          await comes[last]?.();
          await builtEditor(page);
          await pressSave(page);
          // Assert
          expect(await storedPiece()).toContain(`"${DRAG_TEXT} `);
          await context.close();
        },
        400_000,
      );

      it.each<[string, (row: Locator) => Promise<void>, string]>([
        [
          'another type, with what is written in it,',
          async (row) => {
            await chooseType(row, TEXT_TYPE);
            await writeText(row, TEXT);
          },
          TEXT,
        ],
        ['a pasted piece', (row) => row.locator('.h5peditor-paste-button').first().click(), '"H5P.Image '],
        ['no type', (row) => chooseType(row, '-'), '{}'],
      ])(
        '[H5P-006] stands on a slow line when it is %s',
        async (_what, chooseAgain, stands) => {
          // Arrange
          const { context, page, form, storedPiece } = await withNewRow();
          const blanksComes = await holdType(page, BLANKS);
          await copyPicture(form);
          const row = await addRow(form);
          await chooseType(row, BLANKS);
          await row.locator('.h5p-blanks-editor').waitFor();
          await chooseAgain(row);
          // Act
          await blanksComes();
          await builtEditor(page);
          await pressSave(page);
          // Assert
          const piece = await storedPiece();
          expect(piece).toContain(stands);
          expect(piece).not.toContain(BLANKS);
          await context.close();
        },
        400_000,
      );

      it('[H5P-006] stands on a slow line when it is the new activity’s own type', async () => {
        // Arrange
        const { context, page } = await open('/h5p/new');
        const title = `Mitt fleirval ${Date.now()}`;
        const comes = await holdType(page, BLANKS);
        const form = page.frameLocator('iframe.h5p-editor-iframe');
        await form.locator('#h5p-blanks').press('Space');
        await form.locator('.h5peditor-loading').waitFor();
        // Act
        await form.locator('.h5p-hub-icon-hub-icon[aria-expanded="false"]').click();
        await form.locator('#h5p-multichoice').press('Space');
        const question = form.locator('.h5p-confirmation-dialog-popup:visible');
        // WHY: with the keyboard, because the question stands below H5P's frame, which is still low.
        await question.getByRole('button', { name: 'Stadfest' }).press('Enter');
        await form.locator('.field-name-extraTitle input').first().fill(title);
        await comes();
        await builtEditor(page);
        await page.locator('#hvl-editor-save:enabled').press('Enter');
        await page.getByText(t('page.editor.saved'), { exact: true }).waitFor();
        // Assert
        expect(await form.locator('.h5peditor-form').count()).toBe(1);
        const stored = await bench.tb.db.h5PContent.findMany({ where: { title } });
        expect(stored.map(({ mainLibrary }) => mainLibrary)).toEqual([
          expect.stringContaining('H5P.MultiChoice'),
        ]);
        await context.close();
      }, 400_000);
    });
  });
});
