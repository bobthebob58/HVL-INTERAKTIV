/**
 * videoSubmitScreen — whether an «Interaktiv video» (`H5P.InteractiveVideo`) has a submit screen, the only place it
 * sends its score from.
 *
 * Why: H5P sends a video's score when the student presses «Send inn svar» (Submit answers) on a submit screen
 *      (nn: «Innsendingsbilete»). The editor adds one when a new video has loaded; the list is empty when the author
 *      took it away, or saved before opening the tab with the interactions. Without one, no score can come (D-115).
 * Spec: LTI-012, INS-001
 * Invariants:
 *   - Only `interactiveVideo.assets.endscreens` is read, and only a list that holds something counts.
 *   - The parameters are author data: any value is accepted, and nothing throws.
 * Collaborators: ./noScoreReason.ts (a video as the activity), ./columnScore.ts (a video inside a «Kolonne»).
 * Tests: apps/server/test/lti/deepLinking/noScoreActivities.test.ts,
 *   apps/server/test/h5p/scores/columnScore.test.ts
 */
import { objectOf } from '../../learningDesign/safeEditing/subContentNodes.js';

/**
 * Whether an Interactive Video has a submit screen.
 * @param params - The video's content parameters.
 * @returns True when its list of submit screens holds at least one.
 * @example
 * hasSubmitScreen({ interactiveVideo: { assets: { endscreens: [] } } }); // false
 * @spec LTI-012
 */
export function hasSubmitScreen(params: unknown): boolean {
  const { endscreens } = objectOf(objectOf(objectOf(params).interactiveVideo).assets);
  return Array.isArray(endscreens) && endscreens.length > 0;
}
