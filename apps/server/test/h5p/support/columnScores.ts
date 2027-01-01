/**
 * columnScores — reads what a played activity sent as its own score, and waits for the pages of a play to settle.
 *
 * Why: the tests of a Column's score all ask the same question: which results did the activity itself send, in which
 *      visit, and none else (LTI-012).
 * Spec: LTI-012, H5P-009
 * Invariants:
 *   - Only statements the player document dispatched count, and only a `completed` about the activity itself.
 *   - `opened` ends after the 0 ms timer in which a Column sends its score, and after 700 ms without a statement. H5P's
 *     longer timers are not waited for (a Summary has its score read aloud after 3 s).
 * Collaborators: ./xapiCapture.ts, ./xapiLearnerQuestions.ts, ./xapiStatementShape.ts.
 * Tests: ../columnResults.browser.int.test.ts, ../columnResultsResumed.browser.int.test.ts,
 *   ../columnWholePieces.browser.int.test.ts, ../summaryRestore.browser.int.test.ts,
 *   ../videoWithoutSubmitScreen.browser.int.test.ts, ../columnWithPresentation.browser.int.test.ts
 */
import type { RealTypesServer } from '../../support/realTypesPlayer.js';
import type { XapiPlay } from './xapiCapture.js';
import { rootSent, waitForAutosave } from './xapiLearnerQuestions.js';

/**
 * The activity's own results, in order.
 * @param p - The play.
 * @returns For example `['visit 1: 1/2', 'visit 2: 2/2']`.
 */
export const ownResults = (p: XapiPlay): string[] =>
  p.statements
    .filter((s) => s.frame === 'player' && rootSent(p, 'completed')(s))
    .map((s) => {
      const score = s.statement.result?.score;
      return `visit ${s.view}: ${score?.raw}/${score?.max}`;
    });

/** Waits for the activity's own result of the current step, and until no statement follows it. */
export async function scored(p: XapiPlay): Promise<string[]> {
  await p.until('the activity’s own result', rootSent(p, 'completed'));
  await p.quiet();
  return ownResults(p);
}

/** Waits until H5P has stored the learner's state, opens the activity again and lets everything it sends arrive. */
export async function takeBreak(p: XapiPlay, server: RealTypesServer): Promise<void> {
  await waitForAutosave(p, server);
  await p.reload();
  await opened(p);
}

/** Lets the timers that H5P set while it opened the activity run. */
export async function opened(p: XapiPlay): Promise<void> {
  // WHY: a Column sends its score in a timer of 0 ms, so a timer set after the activity stands runs after it.
  await p.frame().evaluate(() => new Promise((done) => setTimeout(done, 100)));
  await p.quiet();
}
