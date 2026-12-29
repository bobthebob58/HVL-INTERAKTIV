/**
 * Browser test of resuming a piece inside an activity: a learner leaves the fill-in-the-blanks question of the real
 * Question Set half done, opens the activity again in a new browser window and finds it as it was left. Played in
 * Chromium on the production player page, with the state H5P's own autosave stored.
 *
 * What the containers among the ten content types keep of their pieces is inside the activity's main state, which the
 * page holds from the start. H5P also lets a piece keep a state of its own, under the piece's ID; that one is not in
 * the page, and H5P asks the server for it. Both ways are tested here, on the same question.
 *
 * Spec: H5P-005, PROD-008
 */
import type { Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  openStateBench,
  type BenchActivity,
  type StateBench,
} from '../learningDesign/safeEditing/learnerStateAfterEditBench.js';
import { QUESTION_SET } from '../learningDesign/safeEditing/learnerStateAfterEditLearners.js';
import { openAsLearner } from '../learningDesign/safeEditing/learnerStateAfterEditPlayer.js';
import { describeWithBrowser } from '../support/browser.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

/** H5P Core's two functions for a learner's stored state, as a content type calls them (h5p.js). */
interface H5pUserData {
  setUserData(id: string, type: string, data: unknown, extras: { subContentId: string }): void;
  getUserData(
    id: string,
    type: string,
    done: (error: unknown, data: unknown) => void,
    subContentId: string,
  ): void;
}

/** The word in each blank the learner sees, in order. */
const blanksShown = (page: Page) =>
  page
    .locator('.h5p-text-input:visible')
    .evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value));

/**
 * The faults of the activity itself. WHY: the bench has the H5P routes alone, so the statements H5P sends about the
 * learner's answers are refused there, whenever they leave the page; Chromium writes that as a failed request.
 */
const activityFaults = (errors: readonly string[]) =>
  errors.filter((error) => !error.startsWith('console: Failed to load resource'));

/** The places in the page's preloaded states; H5P looks a piece's state up by the piece's ID. */
const preloadedPlaces = (page: Page, contentId: string) =>
  page.evaluate((id) => {
    const { H5PIntegration } = window as unknown as {
      H5PIntegration: { contents: Record<string, { contentUserData: object }> };
    };
    return Object.keys(H5PIntegration.contents[`cid-${id}`]!.contentUserData);
  }, contentId);

describeWithServices('[H5P-005] a piece inside an activity, left half done', () => {
  describeWithRealPackages('[H5P-005] the Blanks question of the real Question Set', () => {
    let bench: StateBench;
    let set: BenchActivity;
    beforeAll(async () => {
      bench = await openStateBench();
      set = await bench.importExample('H5P.QuestionSet');
    }, 180_000);
    afterAll(() => bench?.close());

    describeWithBrowser('[H5P-005] opened again in Chromium', (browser) => {
      it('[H5P-005][PROD-008] the learner is back at the question, with the filled blank filled and the others empty', async () => {
        // Arrange: the first question answered, one of the second's three blanks filled, and H5P has saved it
        const left = await openAsLearner(browser(), bench, set.id);
        await QUESTION_SET.play(left.page);
        await bench.savedRows(set.id, QUESTION_SET.saved);
        await left.page.close({ runBeforeUnload: false });
        // Act: a new window, with nothing kept from the first
        const { page, errors } = await openAsLearner(browser(), bench, set.id);
        // Assert: only the question on screen is visible, so the blanks shown also say where the set opened
        await expect.poll(() => blanksShown(page), { timeout: 30_000 }).toEqual(['quiz', '', '']);
        const chosen = page.locator('.h5p-answer[aria-checked="true"]');
        expect(await chosen.count()).toBe(1);
        expect(activityFaults([...left.errors, ...errors])).toEqual([]);
        await page.close({ runBeforeUnload: false });
      }, 120_000);

      it('[H5P-005][PROD-008] a state the question keeps under its own ID is fetched when the activity is open again', async () => {
        // Arrange: H5P stores the half-filled question's state under the question's ID
        const { subContentId } = (set.params as { questions: { subContentId: string }[] }).questions[1]!;
        const halfDone = ['quiz', '', ''];
        const left = await openAsLearner(browser(), bench, set.id);
        const ofPiece = `/h5p/contentUserData/${set.id}/state/${subContentId}`;
        const stored = left.page.waitForResponse((r) => r.url().includes(ofPiece));
        await left.page.evaluate(
          ([id, piece, state]) =>
            (window as unknown as { H5P: H5pUserData }).H5P.setUserData(id, 'state', state, {
              subContentId: piece,
            }),
          [set.id, subContentId, halfDone] as const,
        );
        expect((await stored).status()).toBe(200);
        await left.page.close({ runBeforeUnload: false });
        // Act: opened again, H5P is asked for the question's state
        const { page, errors } = await openAsLearner(browser(), bench, set.id);
        const places = await preloadedPlaces(page, set.id);
        const found = await page.evaluate(
          ([id, piece]) =>
            new Promise((resolve, reject) =>
              (window as unknown as { H5P: H5pUserData }).H5P.getUserData(
                id,
                'state',
                (error, data) => (error ? reject(new Error(String(error))) : resolve(data)),
                piece,
              ),
            ),
          [set.id, subContentId] as const,
        );
        // Assert: the page did not hold it, and the server gave it back as it was left
        expect(places).not.toContain(subContentId);
        expect(found).toEqual(halfDone);
        expect(activityFaults(errors)).toEqual([]);
        await page.close({ runBeforeUnload: false });
      }, 120_000);
    });
  });
});
