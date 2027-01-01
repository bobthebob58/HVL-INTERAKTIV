/**
 * emptySubmitScreens — leaves an empty list of submit screens out of the videos a played «Kolonne» (`H5P.Column`)
 * holds, so that a video without a submit screen does not keep the Kolonne from sending the score of its other tasks.
 *
 * Why: an Interactive Video sends its score from a submit screen (nn: «Innsendingsbilete»). The list of them is empty
 *      when the author took the screen away, or saved before opening the tab with the interactions. The video's code
 *      asks whether the list exists, not whether it holds one, so such a video still says that it is a task when it
 *      holds a question with points (InteractiveVideo 1.27 leaves Single Choice Sets out). The Kolonne then waits for a
 *      result that cannot come and sends no score at all, and the learner's column in Canvas stays empty. Without the
 *      list the video is no task, as the comment in H5P's own code intends, and the Kolonne sends the score of the
 *      others (D-241).
 * Spec: LTI-012, H5P-004
 * Invariants:
 *   - Only an activity whose main library is H5P.Column, only a piece in its `content[].content` that is an
 *     H5P.InteractiveVideo, and only an empty list. Any version of either.
 *   - A Kolonne that is a chapter of an Interactive Book is not touched, nor is a video in a Course Presentation, also
 *     one that stands in a Kolonne: there such a video counts, and its points are in the score. Without the list a
 *     book or a presentation whose only task is such a video would send no score.
 *   - The video looks and works the same to the learner: it shows its submit screen, and the star that opens it, only
 *     when the list holds one. The Kolonne can now end, so the list «Ting å sjå på att» (Things to look at again) can
 *     show under it. The questions in such a video are not in the Kolonne's score; their answers are still sent.
 *   - Parameters that need no change keep their exact text. The model handed on is a copy; the stored row, the editor
 *     and a downloaded package keep the list.
 *   - H5P.Row, whose pieces a Kolonne also counts, is not installed, so a video in a Row is not looked for.
 *     ../scores/columnScore.ts names the test that fails when it is installed.
 * Collaborators: ../H5pPlayerFactory.ts (installs it after ./playedParams.ts), ../scores/columnScore.ts (which pieces a
 *   Kolonne counts).
 * Tests: apps/server/test/h5p/semantics/emptySubmitScreens.test.ts,
 *   apps/server/test/h5p/semantics/emptySubmitScreens.int.test.ts,
 *   apps/server/test/h5p/videoWithoutSubmitScreen.browser.int.test.ts,
 *   apps/server/test/h5p/videoWithSingleChoiceSet.browser.int.test.ts,
 *   apps/server/e2e/columnScoreToCanvas.e2e.test.ts
 */
import type { H5PPlayer, IPlayerModel } from '@lumieducation/h5p-server';
import { isObject, listOf, objectOf } from '../../learningDesign/safeEditing/subContentNodes.js';

/** How the main library of a «Kolonne» begins, whatever its version. */
const COLUMN = 'H5P.Column ';
/** How the library of an «Interaktiv video» begins, whatever its version. */
const INTERACTIVE_VIDEO = 'H5P.InteractiveVideo ';

/**
 * Takes the empty list of submit screens out of one piece of a Kolonne.
 * @returns True when the piece is a video that had one.
 */
function leftOut(piece: Record<string, unknown>): boolean {
  if (typeof piece.library !== 'string' || !piece.library.startsWith(INTERACTIVE_VIDEO)) return false;
  const assets = objectOf(objectOf(objectOf(piece.params).interactiveVideo).assets);
  if (!Array.isArray(assets.endscreens) || assets.endscreens.length > 0) return false;
  // UPSTREAM: https://github.com/h5p/h5p-interactive-video/blob/7319be9206c122a9e19dc6f4f5e13b79a439fa8b/src/scripts/interaction.js#L1495
  // asks whether the list exists. This file can be removed when a release in use asks whether the list holds a submit
  // screen; docs/upstream/h5p-interactive-video-task-without-submit-screen.md is the report for H5P.
  delete assets.endscreens;
  return true;
}

/** A Kolonne's parameters (JSON text) without its videos' empty lists; the same text when there is none. */
function withoutEmptyLists(jsonContent: string): string {
  // WHY: most Kolonner hold no video, and then the text is not parsed at all.
  if (!jsonContent.includes(INTERACTIVE_VIDEO)) return jsonContent;
  const params: unknown = JSON.parse(jsonContent);
  const pieces = listOf(objectOf(params).content).map((entry) => objectOf(objectOf(entry).content));
  return pieces.filter(leftOut).length === 0 ? jsonContent : JSON.stringify(params);
}

/**
 * A player model in which no video standing directly in a played «Kolonne» has an empty list of submit screens.
 * @param model - The model Lumi rendered, with its parameters fitted.
 * @returns A copy of the model; the model itself when it carries no content.
 * @example
 * // H5P.Column 1.22: content[0].content.params.interactiveVideo.assets `{ endscreens: [] }` becomes `{}`
 * @spec LTI-012
 */
export function withoutEmptySubmitScreens(model: IPlayerModel): IPlayerModel {
  // WHY: the renderer hands over whatever Lumi built; read it as unknown rather than trust the type.
  const contents = (model as { integration?: { contents?: unknown } }).integration?.contents;
  if (!isObject(contents)) return model;
  const played = Object.entries(contents).map(([key, content]): [string, unknown] => {
    const { jsonContent, library } = objectOf(content);
    if (typeof jsonContent !== 'string' || typeof library !== 'string' || !library.startsWith(COLUMN))
      return [key, content];
    return [key, { ...objectOf(content), jsonContent: withoutEmptyLists(jsonContent) }];
  });
  const integration = {
    ...model.integration,
    contents: Object.fromEntries(played) as typeof model.integration.contents,
  };
  return { ...model, integration };
}

/**
 * Makes every render of the player leave out the empty lists of submit screens of a Kolonne's videos.
 * @param player - The player, with the identity renderer installed (`render` resolves to the model).
 * @spec LTI-012
 */
export function leaveOutEmptySubmitScreens(player: Pick<H5PPlayer, 'render'>): void {
  const render = player.render.bind(player);
  player.render = async (contentId, actingUser, language, options) =>
    withoutEmptySubmitScreens((await render(contentId, actingUser, language, options)) as IPlayerModel);
}
