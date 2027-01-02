/**
 * columnForm — the clicks an author makes with the pictures of a «Kolonne» (H5P.Column) in H5P's real editor: copy the
 * piece, paste it into a new row, remove it, choose another file, and press «Lagre».
 *
 * Why: whether a pasted file survives the next save depends on the address the form keeps, which only H5P's own copy
 *      and paste produce; several tests make the same clicks.
 * Spec: H5P-004, H5P-006
 * Invariants:
 *   - Every wait is for a state of the form or for the server's answer, never a fixed time.
 *   - `SLOW` bounds each wait: the editor asks for hundreds of files, also when each answer is late.
 * Collaborators: ../learningDesign/patterns/skeletonCreationSettling.ts (when the form is built), ./uploadFixtures.ts.
 * Tests: used by apps/server/test/h5p/pasteThenSaveTwice.browser.int.test.ts,
 *   apps/server/test/h5p/uploadPastedInOtherForm.browser.int.test.ts,
 *   apps/server/test/h5p/pasteOfEndedUpload.browser.int.test.ts,
 *   apps/server/test/h5p/pasteOfPaste.browser.int.test.ts and
 *   apps/server/test/h5p/removedPictureKept.browser.int.test.ts; the save and the limit also by
 *   apps/server/test/h5p/editorListRows.browser.int.test.ts,
 *   apps/server/test/h5p/editorBranchingChoices.browser.int.test.ts,
 *   apps/server/test/h5p/editorCancelledRemoval.browser.int.test.ts and
 *   apps/server/test/h5p/editorUnsavedWhileBuilding.browser.int.test.ts
 */
import type { Frame, Locator, Page } from 'playwright-core';
import { expect } from 'vitest';
import { t } from '../../src/i18n/translate.js';
import { builtEditor } from '../learningDesign/patterns/skeletonCreationSettling.js';
import { PNG_1X1 } from './uploadFixtures.js';

/** How long one wait may last on a slow line, in milliseconds.
 *  @spec H5P-006 */
export const SLOW = 120_000;

/** The rows of a form that hold a piece, and those among them whose piece is a picture. */
const rowsOf = (form: Frame): Locator =>
  form.locator('li.h5p-li').filter({ has: form.locator('.field.library') });
const pictureRowsOf = (form: Frame): Locator =>
  rowsOf(form).filter({ has: form.locator('.field.image a.thumbnail') });

/**
 * Copies the first picture's piece with H5P's «Kopier».
 * @param form - H5P's editor frame.
 */
export const copyPicture = (form: Frame): Promise<void> =>
  pictureRowsOf(form).first().locator('.h5peditor-copy-button').first().click();

/**
 * Adds a row and pastes the copied piece into it.
 * @param page - The page the form is on.
 * @param form - H5P's editor frame.
 */
export async function pastePictureInNewRow(page: Page, form: Frame): Promise<void> {
  const before = await pictureRowsOf(form).count();
  await form.getByRole('button', { name: 'Legg til innhald', exact: true }).click();
  await rowsOf(form).last().locator('.h5peditor-paste-button:enabled').first().click();
  await expect.poll(() => pictureRowsOf(form).count(), { timeout: SLOW }).toBe(before + 1);
  await builtEditor(page);
}

/**
 * Removes the first picture's row and confirms it.
 * @param form - H5P's editor frame.
 */
export async function removeFirstPicture(form: Frame): Promise<void> {
  const before = await pictureRowsOf(form).count();
  await pictureRowsOf(form).first().locator('.list-item-title-bar .remove').first().click();
  await form
    .locator('.h5p-confirmation-dialog-popup:visible')
    .getByRole('button', { name: 'Stadfest' })
    .click();
  await expect.poll(() => pictureRowsOf(form).count(), { timeout: SLOW }).toBe(before - 1);
}

/**
 * Chooses a new file, one pixel wide, for the first picture, and waits until the form shows it.
 * @param page - The page the form is on.
 * @param form - H5P's editor frame.
 */
export async function chooseNewPicture(page: Page, form: Frame): Promise<void> {
  const field = pictureRowsOf(form).first().locator('.field.image a.thumbnail').first();
  const shown = field.locator('img').first();
  const old = await shown.getAttribute('src');
  const uploaded = page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().includes('action=files'),
  );
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), field.click()]);
  await chooser.setFiles({ name: 'eige.png', mimeType: 'image/png', buffer: PNG_1X1 });
  expect((await uploaded).status()).toBe(200);
  // WHY: the editor draws the picture anew when the upload has got its name.
  await expect.poll(() => shown.getAttribute('src'), { timeout: SLOW }).not.toBe(old);
}

/**
 * Presses «Lagre» and waits until the page says «Lagra.».
 * @param page - The editor page of an activity that is stored already.
 */
export async function pressSave(page: Page): Promise<void> {
  const answered = page.waitForResponse((r) => r.request().method() === 'PUT', { timeout: SLOW });
  // WHY: with the keyboard, because H5P gives its frame a new height while the form fills in; a click that lands while
  // «Lagre» moves sends nothing.
  await page.locator('#hvl-editor-save:enabled').press('Enter');
  expect((await answered).status()).toBe(200);
  await page.getByText(t('page.editor.saved', {}, 'nn'), { exact: true }).waitFor();
}

/**
 * Opens an activity in the player and gives the width of the first picture it shows, once that is loaded.
 * @param page - The page to use.
 * @param address - The player's address.
 * @returns The picture's own width in pixels.
 */
export async function pictureWidthInPlayer(page: Page, address: string): Promise<number> {
  await page.goto(address);
  const width = () =>
    page.locator('.h5p-image img').evaluate((img) => (img as HTMLImageElement).naturalWidth);
  await expect.poll(width, { timeout: SLOW }).toBeGreaterThan(0);
  return width();
}
