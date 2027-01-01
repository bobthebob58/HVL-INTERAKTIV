/**
 * scoredPiecePlay — answers the pieces of ./scoredPieces.ts in Chromium as a learner would, right or wrong.
 *
 * Why: the tests of a Column's score answer the same pieces in several orders, before and after a break (LTI-012).
 * Spec: LTI-012, H5P-009
 * Invariants:
 *   - Each step waits for what the learner would see next (the next question, the next group, the result), never for
 *     a fixed time.
 *   - `where` is the player document or one piece's own box in it; `pieceAt` finds that box.
 * Collaborators: ./scoredPieces.ts, playwright-core.
 * Tests: apps/server/test/h5p/columnResults.browser.int.test.ts,
 *   apps/server/test/h5p/columnResultsResumed.browser.int.test.ts,
 *   apps/server/test/h5p/columnWholePieces.browser.int.test.ts,
 *   apps/server/test/h5p/summaryRestore.browser.int.test.ts, apps/server/e2e/columnScoreToCanvas.e2e.test.ts,
 *   apps/server/test/h5p/videoWithoutSubmitScreen.browser.int.test.ts,
 *   apps/server/test/h5p/columnWithPresentation.browser.int.test.ts
 */
import type { Frame, Locator } from 'playwright-core';

/** H5P's check button: JoubelUI in most types, the Daylight theme's in the others. */
const CHECK = '.h5p-question-check-answer:visible, .h5p-theme-check:visible';

/**
 * The box of a Column's own piece.
 * @param player - The player document.
 * @param place - 0 for the first piece.
 */
export const pieceAt = (player: Frame, place: number): Locator =>
  player.locator('.h5p-column-content').nth(place);

/** Picks an option of the MultiChoice in `where` and presses «Sjekk»; `right` is the first option. */
export async function answerMultiChoice(where: Locator, right = true): Promise<void> {
  await where
    .locator('.h5p-answer:visible')
    .nth(right ? 0 : 1)
    .click();
  await where.locator(CHECK).first().click();
}

/** Presses «Sjekk» in `where` without changing the answer that stands there. */
export const pressCheck = (where: Locator): Promise<void> => where.locator(CHECK).first().click();

/**
 * Answers the questions of a Single Choice Set and waits until the set shows the next question or its result.
 * @param where - The set's box.
 * @param answers - The alternatives to choose, one for each question from the current one, e.g. `rett ein`.
 * @param ownButton - The set waits for its own «Neste» button (its automatic step is off).
 */
export async function answerSet(
  where: Locator,
  answers: readonly string[],
  ownButton = false,
): Promise<void> {
  for (const answer of answers) {
    const alternative = where.locator('.h5p-sc-current-slide .h5p-sc-alternative', { hasText: answer });
    await alternative.click();
    // WHY: after the last question the set shows a button to its result in place of the one to the next question.
    if (ownButton)
      await where
        .getByRole('button', { name: /Neste|resultat/ })
        .filter({ visible: true })
        .first()
        .click();
    await alternative.waitFor({ state: 'detached' });
  }
}

/**
 * Chooses statements in a Summary and waits until H5P has judged each one.
 * @param where - The Summary's box.
 * @param statements - The statements to choose, in order, e.g. `gale to` and then `rett to`.
 */
export async function answerSummary(where: Locator, statements: readonly string[]): Promise<void> {
  for (const statement of statements) {
    const option = where.locator('.summary-options li', { hasText: statement });
    await option.click();
    // WHY: a right statement fades out with its group before the next group shows; a wrong one is marked and stays.
    if (statement.startsWith('rett')) await option.waitFor({ state: 'hidden' });
    else await where.locator('.summary-options li.summary-failed', { hasText: statement }).waitFor();
  }
}

/** Goes to the next slide of the Course Presentation in `where` and waits until it stands still. */
export async function nextSlide(where: Locator): Promise<void> {
  const slide = where.locator('.h5p-slide');
  const current = () => slide.evaluateAll((all) => all.findIndex((s) => s.classList.contains('h5p-current')));
  const from = await current();
  await where.getByRole('button', { name: 'Neste side' }).click();
  await slide
    .nth(from + 1)
    .and(where.locator('.h5p-current:not(.h5p-animate)'))
    .waitFor();
}
