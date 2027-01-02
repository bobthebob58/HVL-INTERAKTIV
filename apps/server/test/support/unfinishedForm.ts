/**
 * unfinishedForm — an example in H5P's real editor while the editor still waits for one of its content types, and what
 * an author does in it with the mouse alone: upload a picture and drag an answer to another place in a Question Set, and
 * select the text in the title of any example.
 *
 * Why: as long as the form is unfinished, H5P's own values and the person's come side by side, and the question about
 *      unsaved work (D-248) must tell them apart. Which request is late or fails is the test's choice.
 * Spec: UD-006, H5P-006
 * Invariants:
 *   - Nothing is typed, because typing counts by itself.
 *   - Each act is done only when the form shows its outcome: the uploaded picture, the new order of the answers, or the
 *     selected text.
 *   - The page is tall enough for the whole form, so that a drag in H5P's frame is not cut off by scrolling.
 * Collaborators: ./editorLists.ts (the drag), ./columnForm.ts (`SLOW`), ./realPackages.ts, ./uploadFixtures.ts.
 * Tests: used by apps/server/test/h5p/editorUnsavedFailedFetch.browser.int.test.ts and
 *   apps/server/test/h5p/editorUnsavedWhileBuilding.browser.int.test.ts
 */
import { join } from 'node:path';
import type { Browser, Frame, Page, Route } from 'playwright-core';
import { expect } from 'vitest';
import { SLOW } from './columnForm.js';
import { dragAbove, listOf, type ListBench } from './editorLists.js';
import { REAL_PACKAGES_DIR } from './realPackages.js';
import { PNG_1X1 } from './uploadFixtures.js';

/** The request for the last of the content types that the example's questions have, H5P's Fill in the Blanks. */
export const BLANKS_ASKED_FOR = /action=libraries.*machineName=H5P\.Blanks/;

/** The request for one of the content types that the pieces of the Column example have, H5P's Text. */
export const TEXT_ASKED_FOR = /action=libraries.*machineName=H5P\.AdvancedText/;

/**
 * Opens the example in the editor, as far as it gets.
 * @param bench - The test's server, author and address.
 * @param browser - The browser to open a page in.
 * @param requests - The requests that `answer` handles.
 * @param answer - Cuts a request off or holds it back.
 * @param type - The example's content type, e.g. `Column`.
 * @returns The page and H5P's editor frame, once the form can be saved.
 */
export async function openUnfinished(
  { tb, author, base }: ListBench,
  browser: Browser,
  requests: RegExp,
  answer: (route: Route) => Promise<void>,
  type = 'QuestionSet',
): Promise<{ page: Page; form: Frame }> {
  const contentId = await tb.importPackage(author, join(REAL_PACKAGES_DIR, `H5P.${type}.h5p`));
  const context = await browser.newContext({
    viewport: { width: 1280, height: 6000 },
    extraHTTPHeaders: { [author.header[0]]: author.header[1] },
  });
  context.setDefaultTimeout(SLOW);
  const page = await context.newPage();
  await page.route(requests, answer);
  await page.goto(`${base}/h5p/edit/${contentId}`);
  await page.locator('#hvl-editor-save:enabled').waitFor();
  const form = (await (await page.waitForSelector('iframe.h5p-editor-iframe')).contentFrame()) as Frame;
  return { page, form };
}

/**
 * Opens the group with the introduction's picture, uploads one and waits until the form shows it.
 * @param page - The page the form is on.
 * @param form - H5P's editor frame.
 */
export async function uploadPicture(page: Page, form: Frame): Promise<void> {
  await form.locator('.field-name-extraTitle input').first().click();
  await form.locator('.field.group > .title').first().click();
  const picture = form
    .locator('.field.image')
    .filter({ has: form.locator('a.add:visible') })
    .first();
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), picture.locator('a.add').click()]);
  await chooser.setFiles({ name: 'eige.png', mimeType: 'image/png', buffer: PNG_1X1 });
  await form.locator('.field.image a.thumbnail img').first().waitFor();
}

/**
 * Drags the second answer of the first question above the first one, and waits until they have changed places.
 * @param page - The page the form is on.
 * @param form - H5P's editor frame.
 */
export async function dragAnswer(page: Page, form: Frame): Promise<void> {
  const list = listOf(form, 'answers');
  const texts = list.locator(':scope > li .field-name-text .ckeditor');
  await texts.nth(1).waitFor();
  const [first = '', second = ''] = (await texts.allTextContents()).map((text) => text.trim());
  await dragAbove(page, list, second, first);
  await expect
    .poll(async () => (await texts.allTextContents()).map((text) => text.trim()).slice(0, 2), {
      timeout: SLOW,
    })
    .toEqual([second, first]);
}

/**
 * Selects the text in the title field with the mouse, and lets something happen before the button is let go.
 * @param page - The page the form is on.
 * @param form - H5P's editor frame.
 * @param meanwhile - What happens between the press and the release.
 */
export async function selectTitle(page: Page, form: Frame, meanwhile: () => Promise<unknown>): Promise<void> {
  const title = form.locator('.field-name-extraTitle input').first();
  const box = await title.boundingBox();
  if (!box) throw new Error('The title is not in view');
  await page.mouse.move(box.x + 10, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 120, box.y + box.height / 2, { steps: 5 });
  await meanwhile();
  await page.mouse.up();
  const selected = () =>
    title.evaluate((field: HTMLInputElement) => (field.selectionEnd ?? 0) - (field.selectionStart ?? 0));
  await expect.poll(selected, { timeout: SLOW }).toBeGreaterThan(0);
}
