/**
 * noScoreReason — the one rule that says when an activity, as it is set up, can never send a score, and why.
 *
 * Why: some activities have no gradable root result (D-115, D-205, D-241): ImageHotspots sends no xAPI statement at
 *      all; InteractiveVideo sends its score only from a submit screen; BranchingScenario with the scoring option
 *      `no-score` has a maximum of 0; a Course Presentation may be unable to send from its summary slide; and a Column
 *      sends none when no piece in it can report one. The Deep Linking picker tells the teacher before a graded
 *      placement makes a gradebook column that stays empty, and Insight shows «not available» instead of 0. Both ask
 *      this file, so they never disagree.
 * Spec: LTI-012, LTI-013, INS-001
 * Invariants:
 *   - `H5P.ImageHotspots` always; `H5P.InteractiveVideo` without a submit screen (./videoSubmitScreen.ts);
 *     `H5P.BranchingScenario` whose `branchingScenario.scoringOptionGroup.scoringOption` is neither
 *     `static-end-score` nor `dynamic-score` (H5P's own default is `no-score`); `H5P.CoursePresentation` as
 *     ./coursePresentationScore.ts says; `H5P.Column` as ./columnScore.ts says. Every other activity counts as one
 *     that can send a score.
 *   - A reason is given only when no score can come. The opposite does not hold. Some more activities send none, and
 *     are not found here: a video with a submit screen but no question, or a presentation without a task, each alone
 *     or as the only possible task in a Column; a Column whose only task is a video with a submit screen, when that
 *     video's only task is its closing Summary (./columnScore.ts, which also names a case of an older video version);
 *     a Column that holds, beside other tasks, a presentation in active-surface mode that has a task and where «Skjul
 *     samandrag» (Hide summary slide) is off; an Interactive Book without tasks or without its summary page.
 *   - The parameters are author data: any value is accepted, and nothing throws.
 * Collaborators: ./videoSubmitScreen.ts, ./coursePresentationScore.ts, ./columnScore.ts,
 *   ../../lti/deepLinking/noScoreActivities.ts and ../../insight/content/activityCapabilities.ts (the two callers).
 * Tests: apps/server/test/lti/deepLinking/noScoreActivities.test.ts,
 *   apps/server/test/h5p/scores/columnScore.test.ts, apps/server/test/insight/questionCatalogue.test.ts,
 *   apps/server/test/lti/deepLinking/noScoreNotice.int.test.ts
 */
import { objectOf } from '../../learningDesign/safeEditing/subContentNodes.js';
import { columnCanSendScore } from './columnScore.js';
import { coursePresentationNoScore, type CoursePresentationNoScore } from './coursePresentationScore.js';
import { hasSubmitScreen } from './videoSubmitScreen.js';

/** Why an activity sends no score; also the last part of the picker's locale key (`deepLinkGrading.noScore`). */
export type NoScoreReason =
  'noStatements' | 'noSubmitScreen' | 'noScoring' | 'noScoredTask' | CoursePresentationNoScore;

/** The scoring options with which a BranchingScenario sends a score (its semantics' `scoringOption`). */
const SCORED_OPTIONS: readonly unknown[] = ['static-end-score', 'dynamic-score'];

/**
 * Tells whether, and why, an activity can never send a score.
 * @param mainLibrary - `H5PContent.mainLibrary`, a machine name such as `H5P.InteractiveVideo`.
 * @param params - The activity's content parameters (`H5PContent.params`).
 * @returns The reason, or undefined for an activity that can send a score.
 * @example
 * noScoreReasonOf('H5P.ImageHotspots', {}); // 'noStatements'
 * @spec LTI-012
 */
export function noScoreReasonOf(mainLibrary: string, params: unknown): NoScoreReason | undefined {
  switch (mainLibrary) {
    case 'H5P.ImageHotspots':
      return 'noStatements';
    case 'H5P.InteractiveVideo':
      return hasSubmitScreen(params) ? undefined : 'noSubmitScreen';
    case 'H5P.BranchingScenario': {
      const scenario = objectOf(objectOf(params).branchingScenario);
      const option = objectOf(scenario.scoringOptionGroup).scoringOption;
      return SCORED_OPTIONS.includes(option) ? undefined : 'noScoring';
    }
    case 'H5P.CoursePresentation':
      return coursePresentationNoScore(params);
    case 'H5P.Column':
      return columnCanSendScore(params) ? undefined : 'noScoredTask';
    default:
      return undefined;
  }
}
