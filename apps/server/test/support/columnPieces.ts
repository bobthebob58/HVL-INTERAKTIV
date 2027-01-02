/**
 * columnPieces — the clicks an author makes to add a piece to a «Kolonne» (H5P.Column) in H5P's real editor and to choose,
 * or choose again, its content type; and a hold on the server's answer for a content type.
 *
 * Why: what a piece ends as depends on the order of the author's choices and the server's answers (D-249), and several
 *      tests set that order.
 * Spec: AUTH-003, H5P-007
 * Invariants:
 *   - Only an answer with the content type is held back; a refusal goes through at once.
 *   - `writeText` returns when CKEditor has the text and H5P's form is told of it.
 * Collaborators: ./columnForm.ts (the other clicks).
 * Tests: used by apps/server/test/h5p/editorNewLogin.browser.int.test.ts and
 *   apps/server/test/h5p/editorNewestChoice.browser.int.test.ts
 */
import type { Frame, Locator, Page } from 'playwright-core';

/** Adds a row to a «Kolonne» and gives it. */
export async function addRow(form: Frame): Promise<Locator> {
  await form.getByRole('button', { name: 'Legg til innhald', exact: true }).click();
  const row = form
    .locator('li.h5p-li')
    .filter({ has: form.locator('.field.library') })
    .last();
  await row.locator('option[value^="H5P.Blanks "]').waitFor({ state: 'attached' });
  return row;
}

/** Chooses a content type in a row, in the version the «Kolonne» offers; `-` for none. */
export async function chooseType(row: Locator, machineName: string): Promise<void> {
  const select = row.locator('.field.library > select').first();
  const option = select.locator(
    machineName === '-' ? 'option[value="-"]' : `option[value^="${machineName} "]`,
  );
  await select.selectOption((await option.getAttribute('value')) ?? '');
}

/** The fields of a «Fyll inn orda» (H5P.Blanks), which H5P builds once it has the content type. */
export const blanksFields = (within: Frame | Locator): Locator =>
  within.locator('.field-name-blanksText, label[for^="field-questions-"]');

/** Writes in the row's «Tekst» (H5P.AdvancedText). */
export async function writeText(row: Locator, text: string): Promise<void> {
  const field = row.locator('.field-name-text').first();
  await field.locator('.ckeditor').first().click();
  const writing = field.locator('.ck-editor__editable.ck-focused');
  await writing.waitFor();
  await writing.pressSequentially(text);
}

/**
 * Holds the server's answer for a content type back until the test lets it go.
 * @returns Lets the answer go and waits until the page has it.
 */
export async function holdType(page: Page, machineName: string): Promise<() => Promise<void>> {
  let release: () => void = () => undefined;
  const released = new Promise<void>((resolve) => (release = resolve));
  const address = new RegExp(`action=libraries.*machineName=${machineName.replace('.', '\\.')}&`);
  await page.route(address, async (route) => {
    const response = await route.fetch();
    if (response.ok()) await released;
    await route.fulfill({ response });
  });
  const arrived = page.waitForResponse((r) => address.test(r.url()) && r.ok(), { timeout: 240_000 });
  // WHY: a test that fails before it lets the answer go would else end with a second error about this wait.
  arrived.catch(() => undefined);
  return async () => {
    release();
    await (await arrived).finished();
  };
}
