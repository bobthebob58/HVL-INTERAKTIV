/**
 * Browser test of unsaved work while H5P still builds the form on a slow line (D-248), in H5P's real editor: the answer
 * about a Question Set's Fill in the Blanks is held back until the author has done something with the mouse alone. An
 * uploaded picture and a dragged answer make the browser ask, before and after the form is complete. A picture that has
 * been saved does not, nor do clicks that only open and choose things, although H5P fills in values after them. The answer
 * about a Column's Text comes while the author selects the text in the title: what H5P then fills in is no work.
 *
 * Spec: UD-006, H5P-006
 */
import type { Frame, Page, Route } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { builtEditor } from '../learningDesign/patterns/skeletonCreationSettling.js';
import { describeWithBrowser } from '../support/browser.js';
import { pressSave } from '../support/columnForm.js';
import { listOf } from '../support/editorLists.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { leave, reload } from '../support/leavingPage.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';
import {
  BLANKS_ASKED_FOR,
  dragAnswer,
  openUnfinished,
  selectTitle,
  TEXT_ASKED_FOR,
  uploadPicture,
} from '../support/unfinishedForm.js';

/** WHY: absence. The page reads a complete form twice, a quarter of a second apart, before every change counts. */
const TAKEN_OVER_MS = 1_500;

/** An answer to a request that waits until it is let through. */
function heldBack(): { answer: (route: Route) => Promise<void>; letThrough: () => void } {
  let letThrough = (): void => undefined;
  const held = new Promise<void>((resolve) => (letThrough = resolve));
  return { answer: (route) => held.then(() => route.fallback()), letThrough };
}

/** Clicks that change nothing: in the title, on a group, in an answer, on its title, which closes it, and on the next question. */
async function lookAround(_page: Page, form: Frame): Promise<void> {
  const answer = listOf(form, 'answers').locator(':scope > li').first();
  await form.locator('.field-name-extraTitle input').first().click();
  await form.locator('.field.group > .title').first().click();
  await answer.locator('.ckeditor').first().click();
  await answer.locator('.list-item-title-bar .h5peditor-label').first().click();
  await form.locator('.h5p-vtab-a').nth(1).click();
}

describeWithServices('[UD-006] a form that H5P still builds', () => {
  describeWithRealPackages('[UD-006] of a Question Set or a Column', () => {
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
      /** Lets the author act while H5P waits; returns what came of leaving then, when asked for, and afterwards. */
      const around = async (work: (page: Page, form: Frame) => Promise<void>, leaveMeanwhile: boolean) => {
        const { answer, letThrough } = heldBack();
        const bench = { tb, author, base };
        const { page, form } = await openUnfinished(bench, browser(), BLANKS_ASKED_FOR, answer);
        await work(page, form);
        const outcomes = leaveMeanwhile ? [await leave(page, reload(page))] : [];
        letThrough();
        await builtEditor(page);
        await new Promise((resolve) => setTimeout(resolve, TAKEN_OVER_MS));
        outcomes.push(await leave(page, reload(page)));
        await page.context().close();
        return outcomes;
      };

      it('[UD-006] does not ask when H5P fills in a piece while the author selects text in the title', async () => {
        // Arrange
        const { answer, letThrough } = heldBack();
        const bench = { tb, author, base };
        const { page, form } = await openUnfinished(bench, browser(), TEXT_ASKED_FOR, answer, 'Column');
        // Act
        await selectTitle(page, form, () => {
          letThrough();
          return builtEditor(page);
        });
        await new Promise((resolve) => setTimeout(resolve, TAKEN_OVER_MS));
        const outcome = await leave(page, reload(page));
        // Assert
        expect(outcome).toBe('left');
        await page.context().close();
      }, 400_000);

      it.each([
        ['an uploaded picture', uploadPicture],
        ['a dragged answer', dragAnswer],
      ])(
        '[UD-006] asks after %s, before and after the form is complete',
        async (_what, work) => {
          expect(await around(work, true)).toEqual(['asked', 'asked']);
        },
        400_000,
      );

      it('[UD-006] does not ask for a picture that was saved before the form is complete', async () => {
        // WHY: the open form keeps the upload's address after the save, and H5P fills in values after it.
        const uploadAndSave = (page: Page, form: Frame) =>
          uploadPicture(page, form).then(() => pressSave(page));
        expect(await around(uploadAndSave, false)).toEqual(['left']);
      }, 400_000);

      it('[UD-006] does not ask after clicks that change nothing, when H5P fills in values after them', async () => {
        expect(await around(lookAround, false)).toEqual(['left']);
      }, 400_000);
    });
  });
});
