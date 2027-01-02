/**
 * Browser test that an author who has only looked at HVL's example of each of the ten content types is not asked about
 * unsaved work (D-248): in H5P's real editor, with its groups and rows opened, its fields focused and its pieces opened
 * and closed with «Ferdig» (Done), the page is left without a question. One letter in the title then makes the browser
 * ask, so the silence is not that of a page which never asks. CKEditor leaves the formatted texts of these examples as
 * they are; texts that it writes anew: ./editorUnsavedTexts.browser.int.test.ts.
 *
 * Spec: UD-006, H5P-002
 */
import { join } from 'node:path';
import type { Frame, Locator, Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { HVL_TOP10_CONTENT_TYPES } from '../../src/h5p/HvlTop10ContentTypeFilter.js';
import { builtEditor } from '../learningDesign/patterns/skeletonCreationSettling.js';
import { describeWithBrowser } from '../support/browser.js';
import { SLOW } from '../support/columnForm.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { leave, reload } from '../support/leavingPage.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

/** What a person opens by a click: the groups and the rows of a list. */
const CLOSED = '.field.group > .title, .list-item-title-bar .title, .h5peditor-label-wrapper .title';
const FIELDS = '.ckeditor:visible, input.h5peditor-text:visible, textarea:visible';

/** Where a type keeps pieces that open in a form of their own, and what to click before. */
const PIECES: Readonly<Record<string, { first?: string[]; piece: string }>> = {
  'H5P.BranchingScenario': { piece: '.canvas .draggable .draggable-wrapper' },
  'H5P.CoursePresentation': { piece: '.h5p-current .h5p-element' },
  'H5P.InteractiveVideo': {
    // WHY: an element shows only at its own time in the video; its dot on the timeline goes there.
    first: ['.h5peditor-tabs >> text=Legg til interaktive element', '.h5p-seekbar-interaction'],
    piece: '.h5p-interaction',
  },
};

/** Clicks those of the elements that can be clicked now; returns how many. */
async function clickEach(all: Locator, most = 6): Promise<number> {
  let clicked = 0;
  for (let i = 0; i < Math.min(await all.count(), most); i++) {
    // WHY: an opened row covers or hides others; they are the next round's or another type's.
    await all
      .nth(i)
      .click({ timeout: 1_500 })
      .then(
        () => (clicked += 1),
        () => undefined,
      );
  }
  return clicked;
}

/** Opens each piece in its own form and closes it with «Ferdig»; returns how many. */
async function openPieces(page: Page, form: Frame, type: string): Promise<number> {
  const where = PIECES[type];
  if (!where) return 0;
  for (const first of where.first ?? []) await form.locator(first).first().click();
  const pieces = form.locator(where.piece);
  await pieces.first().waitFor();
  const done = form.getByRole('button', { name: 'Ferdig', exact: true }).last();
  const count = Math.min(await pieces.count(), 3);
  for (let i = 0; i < count; i++) {
    await pieces.nth(i).dblclick();
    await done.waitFor();
    await builtEditor(page);
    await done.click();
    await done.waitFor({ state: 'hidden' });
  }
  return count;
}

describeWithServices('[UD-006] looking at an example in the editor', () => {
  describeWithRealPackages('[UD-006] of each of the ten real content types', () => {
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
      it.each(HVL_TOP10_CONTENT_TYPES)(
        '[UD-006] %s: no question after looking, one after a letter',
        async (type) => {
          // Arrange: the first key comes as soon as the form can be saved, while H5P still fills in values
          const contentId = await tb.importPackage(author, join(REAL_PACKAGES_DIR, `${type}.h5p`));
          const [name, value] = author.header;
          const context = await browser().newContext({ extraHTTPHeaders: { [name]: value } });
          context.setDefaultTimeout(SLOW);
          const page = await context.newPage();
          const open = async () => {
            await page.goto(`${base}/h5p/edit/${contentId}`);
            await page.locator('#hvl-editor-save:enabled').waitFor();
            const frame = await (await page.waitForSelector('iframe.h5p-editor-iframe')).contentFrame();
            const title = (frame as Frame).locator('.field-name-extraTitle input').first();
            await title.press('Shift');
            return { title, form: await builtEditor(page) };
          };
          const { form } = await open();
          await form
            .locator('.shepherd-cancel-link, .tour-button')
            .first()
            .click({ timeout: 1_500 })
            .catch(() => undefined);
          // Act
          const opened = (await clickEach(form.locator(CLOSED))) + (await clickEach(form.locator(FIELDS)));
          const pieces = await openPieces(page, form, type);
          await builtEditor(page);
          const afterLooking = await leave(page, reload(page));
          await (await open()).title.press('a');
          const afterLetter = await leave(page, reload(page));
          // Assert
          expect([opened > 0, pieces > 0]).toEqual([true, type in PIECES]);
          expect([afterLooking, afterLetter]).toEqual(['left', 'asked']);
          await context.close();
        },
        600_000,
      );
    });
  });
});
