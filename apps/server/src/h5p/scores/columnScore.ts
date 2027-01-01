/**
 * columnScore — whether a «Kolonne» (`H5P.Column`) holds a piece that can report a score. When none does, the
 * Kolonne never sends one.
 *
 * Why: a Kolonne adds up the scores its tasks report and sends its own `completed` when every task has reported. With
 *      no task it sends nothing, so a graded placement in Canvas stays empty, and «Innsikt» (Insight) has no result
 *      to count. Which pieces are tasks is the library's own rule (`Column.isTask` in `scripts/h5p-column.js`): a
 *      piece that answers for itself (`isTask`), else a list of names, repeated here as `COLUMN_TASK_TYPES`.
 * Spec: LTI-012, INS-001
 * Invariants:
 *   - `COLUMN_TASK_TYPES` is the list in the installed library, name for name; a test compares the two, so a Kolonne
 *     release that counts another type fails it.
 *   - Two of the types answer for themselves and are judged by their settings: a video by its submit screen
 *     (./videoSubmitScreen.ts), a presentation as below.
 *   - A presentation counts only when it can send its score itself (./coursePresentationScore.ts) and «Skjul
 *     samandrag» (Hide summary slide) is off: with it on, the presentation says that it is no task, also when a text
 *     field to export brings the summary slide back.
 *   - The answer «no» is certain; «yes» is not. These count here and may still send nothing: a presentation without a
 *     task; a video whose submit screen has no question to submit; and a video with a submit screen whose only task is
 *     its closing Summary (H5P adds that Summary after the Kolonne has asked whether the video is a task).
 *     Beside other tasks, that Summary's points are left out of the score. Both also hold for a video whose only scored
 *     questions are Single Choice Sets when it is an InteractiveVideo 1.27, the version the older H5P.Column 1.18
 *     offers; 1.28 counts such a video.
 *   - Pieces are looked for in `content[].content` only. H5P.Row, which holds pieces of its own, is not installed; the
 *     same test fails when it is, because its pieces would then have to be read too.
 *   - The parameters are author data: nothing here throws on a field of the wrong type.
 * Collaborators: ./noScoreReason.ts, ./videoSubmitScreen.ts, ./coursePresentationScore.ts,
 *   ../semantics/emptySubmitScreens.ts (keeps a video that cannot report from holding the others' score back).
 * Tests: apps/server/test/h5p/scores/columnScore.test.ts
 */
import { listOf, objectOf } from '../../learningDesign/safeEditing/subContentNodes.js';
import { coursePresentationNoScore } from './coursePresentationScore.js';
import { hasSubmitScreen } from './videoSubmitScreen.js';

// UPSTREAM: https://github.com/h5p/h5p-column/blob/9f559cfc17359ffa205fb2c0af429abc15c26e07/scripts/h5p-column.js#L575-L592
// holds the same list (`isTasks`). This copy can be removed when H5P says which types a Column counts in a file the server
// can read.
/** The types a Kolonne counts as tasks when the piece does not answer for itself. */
export const COLUMN_TASK_TYPES: readonly string[] = [
  'H5P.ImageHotspotQuestion',
  'H5P.Blanks',
  'H5P.Essay',
  'H5P.SingleChoiceSet',
  'H5P.MultiChoice',
  'H5P.TrueFalse',
  'H5P.DragQuestion',
  'H5P.Summary',
  'H5P.DragText',
  'H5P.MarkTheWords',
  'H5P.MemoryGame',
  'H5P.QuestionSet',
  'H5P.InteractiveVideo',
  'H5P.CoursePresentation',
  'H5P.DocumentationTool',
  'H5P.MultiMediaChoice',
];

/** Whether one piece of a Kolonne can report a score to it. */
function canReportScore(piece: Record<string, unknown>): boolean {
  const { library, params } = piece;
  const type = typeof library === 'string' ? (library.split(' ')[0] ?? '') : '';
  if (type === 'H5P.InteractiveVideo') return hasSubmitScreen(params);
  if (type === 'H5P.CoursePresentation')
    return !objectOf(objectOf(params).override).hideSummarySlide && !coursePresentationNoScore(params);
  return COLUMN_TASK_TYPES.includes(type);
}

/**
 * Whether a «Kolonne» can send a score at all.
 * @param params - The Kolonne's content parameters.
 * @returns False when no piece in it can report a score.
 * @example
 * columnCanSendScore({ content: [{ content: { library: 'H5P.AdvancedText 1.1' } }] }); // false
 * @spec LTI-012
 */
export function columnCanSendScore(params: unknown): boolean {
  return listOf(objectOf(params).content).some((entry) => canReportScore(objectOf(objectOf(entry).content)));
}
