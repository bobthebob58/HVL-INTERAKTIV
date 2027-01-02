/**
 * editorLists — the clicks an author makes with the rows of a list in H5P's real editor: remove a row and confirm it,
 * add one, move one with its arrow or with the mouse; and what the rows on the page say.
 *
 * Why: a fault in H5P's lists shows as a difference between the rows on the page and the items that are stored, so its
 *      tests make the same clicks in many kinds of list and compare the two by name.
 * Spec: H5P-009
 * Invariants:
 *   - Every wait is for a state of the form, never a fixed time; `SLOW` (./columnForm.ts) bounds it.
 *   - A row is found by the name its text holds, not by its place, so a missing row is seen as missing.
 *   - Errors a script throws are collected from before the page loads, so an error during the load counts too.
 * Collaborators: ./columnForm.ts (the save), ../learningDesign/patterns/skeletonCreationSettling.ts (when the form is
 *   built), ./httpTestbed.ts, ./realPackages.ts.
 * Tests: used by apps/server/test/h5p/editorListRows.browser.int.test.ts, by ./unfinishedForm.ts and, with ./branchingForm.ts, by
 *   apps/server/test/h5p/editorBranchingChoices.browser.int.test.ts and
 *   apps/server/test/h5p/editorCancelledRemoval.browser.int.test.ts
 */
import { join } from 'node:path';
import type { Browser, Frame, Locator, Page } from 'playwright-core';
import { expect } from 'vitest';
import { builtEditor } from '../learningDesign/patterns/skeletonCreationSettling.js';
import { SLOW } from './columnForm.js';
import type { HttpTestbed, TestActor } from './httpTestbed.js';
import { REAL_PACKAGES_DIR } from './realPackages.js';

/** The names of the four items a test puts in a list.
 *  @spec H5P-009 */
export const NAMES = ['Alfa', 'Bravo', 'Charlie', 'Delta'];

/**
 * The name a text holds.
 * @param text - A row's text, or a stored item as JSON.
 * @returns The first name in it, or «ny» (new) when it has none.
 */
export const nameIn = (text: string): string => /Alfa|Bravo|Charlie|Delta/.exec(text)?.[0] ?? 'ny';

/** Where a test's activities are made and opened. */
export interface ListBench {
  readonly tb: HttpTestbed;
  readonly author: TestActor;
  readonly base: string;
}

/**
 * Imports an example package, changes its parameters and opens it in the editor.
 * @param bench - The test's server, author and address.
 * @param browser - The browser to open a page in.
 * @param type - The content type, e.g. `Column`.
 * @param change - Changes the parameters in place.
 * @returns The page, H5P's editor frame once it is built, the errors the page and its frames threw, and `stored`, which
 *   reads the parameters from the database.
 */
export async function openChangedForm<Params>(
  { tb, author, base }: ListBench,
  browser: Browser,
  type: string,
  change: (params: Params) => void,
) {
  const id = await tb.importPackage(author, join(REAL_PACKAGES_DIR, `H5P.${type}.h5p`));
  const stored = async (): Promise<Params> =>
    (await tb.db.h5PContent.findUniqueOrThrow({ where: { id } })).params as Params;
  const params = await stored();
  change(params);
  await tb.db.h5PContent.update({ where: { id }, data: { params: params as never } });
  // WHY: a window tall enough for the whole form, because H5P fixes its confirmation to its own frame, and a click
  // cannot scroll the page around the frame down to it.
  const page = await browser.newPage({
    viewport: { width: 1280, height: 6000 },
    extraHTTPHeaders: { [author.header[0]]: author.header[1] },
  });
  page.setDefaultTimeout(SLOW);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`${base}/h5p/edit/${id}`);
  return { page, form: await builtEditor(page), errors, stored };
}

/**
 * The first list of a field, as the element that holds its rows.
 * @param form - H5P's editor frame.
 * @param field - The field's name in the content type's semantics, e.g. `answers`.
 */
export const listOf = (form: Frame, field: string): Locator =>
  form.locator(`ul.h5p-ul[id^="field-${field}-"]`).first();

const rowsOf = (list: Locator): Locator => list.locator(':scope > li');

/**
 * The names of a list's rows on the page, in order.
 * @param list - The list (`listOf`).
 */
export const namesOf = async (list: Locator): Promise<string[]> =>
  (await rowsOf(list).allTextContents()).map(nameIn);

/**
 * The row with a name.
 * @param list - The list (`listOf`).
 * @param name - The name, or «ny» for the last row.
 */
export const rowOf = (list: Locator, name: string): Locator =>
  name === 'ny' ? rowsOf(list).last() : rowsOf(list).filter({ hasText: name });

/**
 * Presses a button of a row's own title bar.
 * @param list - The list (`listOf`).
 * @param name - The row's name (`rowOf`).
 * @param button - The button's class in H5P's editor.
 */
export const pressRowButton = (
  list: Locator,
  name: string,
  button: 'remove' | 'order-up' | 'order-down',
): Promise<void> => rowOf(list, name).locator(`:scope > .list-item-title-bar .${button}`).click();

/**
 * Presses «Stadfest» (confirm) in the question H5P asks before it removes a row.
 * @param form - H5P's editor frame.
 */
export const confirmRemoval = (form: Frame): Promise<void> =>
  form.locator('.h5p-confirmation-dialog-popup:visible').getByRole('button', { name: 'Stadfest' }).click();

/**
 * Removes a row, confirms it and waits until its name is gone from the page.
 * @param form - H5P's editor frame.
 * @param list - The list (`listOf`).
 * @param name - The row's name (`rowOf`).
 */
export async function removeRow(form: Frame, list: Locator, name: string): Promise<void> {
  await pressRowButton(list, name, 'remove');
  await confirmRemoval(form);
  await expect.poll(() => namesOf(list), { timeout: SLOW }).not.toContain(name);
}

/**
 * Adds a row with the list's own button and waits until it is built.
 * @param page - The page the form is on.
 * @param list - The list (`listOf`).
 */
export async function addRow(page: Page, list: Locator): Promise<void> {
  const before = await rowsOf(list).count();
  await list.locator('xpath=following-sibling::*[self::button or @role="button"][1]').click();
  await expect.poll(() => rowsOf(list).count(), { timeout: SLOW }).toBe(before + 1);
  await builtEditor(page);
}

/**
 * Drags a row with the mouse, by its title, to the place of a row above it.
 * @param page - The page the form is on.
 * @param list - The list (`listOf`).
 * @param name - The row's name (`rowOf`).
 * @param above - The name of the row whose place it takes.
 */
export async function dragAbove(page: Page, list: Locator, name: string, above: string): Promise<void> {
  const title = rowOf(list, name).locator(':scope > .list-item-title-bar > .h5peditor-label');
  await title.scrollIntoViewIfNeeded();
  const [from, to] = [await title.boundingBox(), await rowOf(list, above).boundingBox()];
  if (!from || !to) throw new Error(`The rows ${name} and ${above} are not in view`);
  await page.mouse.move(from.x + 20, from.y + 5);
  await page.mouse.down();
  // WHY: in many small moves, because H5P moves the row past one neighbour for each move of the mouse.
  await page.mouse.move(from.x + 20, to.y + 2, { steps: 40 });
  await page.mouse.up();
}
