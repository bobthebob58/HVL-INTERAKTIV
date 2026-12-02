/**
 * studioAnswers — the studio's texts in the preview, read from the real `content/` folder through the server's own
 * file-only loader and answer builders (D-184): the overview with the phases and patterns, the guide, and each
 * pattern's page.
 *
 * Why: ALU edits `content/` without code (PED-001). With these answers a change to a phase text or a pattern shows in
 *      the preview after a reload of the server, as in the real studio, and the preview shows exactly the server's
 *      answers rather than copies of them (NFR-008).
 * Spec: NFR-008
 * Invariants:
 *   - Reads files under `content/` only, as `npm run content:check` does; no database, service or network.
 *   - A content error never stops the preview: the problems are kept for the chooser page, and the studio routes
 *     answer 503 with the preview's message until the files are fixed.
 *   - Every pattern counts as available, so its «create» button shows; pressing it is a save, which the preview
 *     refuses (./routeTable.mjs).
 * Collaborators: apps/server/src/learningDesign/content/loadStudioContent.ts,
 *   apps/server/src/learningDesign/http/studioContentAnswers.ts, ./apiAnswers.mjs, ./chooserPage.mjs.
 * Tests: tools/web-preview/test/routeTable.test.mjs
 */
import { formatContentProblem } from '../../apps/server/src/learningDesign/content/contentProblem.ts';
import { loadStudioContent } from '../../apps/server/src/learningDesign/content/loadStudioContent.ts';
import {
  guideAnswer,
  patternDetailAnswer,
  studioOverviewAnswer,
} from '../../apps/server/src/learningDesign/http/studioContentAnswers.ts';

/** Says every pattern can be created now; the server asks the installed H5P libraries instead. */
const EVERY_PATTERN_AVAILABLE = { availability: async () => ({ available: true, contentTypes: [] }) };

/**
 * Loads the studio content once.
 * @param {string} [root] - The content folder; the repository's `content/` by default.
 * @returns {{ content: object | undefined, problems: string[] }} The content, or the problems that stopped it.
 */
export function loadPreviewStudio(root) {
  try {
    return { content: loadStudioContent(root), problems: [] };
  } catch (error) {
    if (!Array.isArray(error?.problems)) throw error;
    return { content: undefined, problems: error.problems.map(formatContentProblem) };
  }
}

/**
 * The answers of the three studio routes, by `operationId`. Each takes the studio and the request context and
 * returns the body, or `undefined` for 404.
 */
export const STUDIO_ANSWERS = Object.freeze({
  getStudioOverview: (studio) => studioOverviewAnswer(studio.content, EVERY_PATTERN_AVAILABLE),
  getStudioGuide: (studio, ctx) => guideAnswer(studio.content, ctx.params.locale),
  getPatternDetail: (studio, ctx) =>
    patternDetailAnswer(studio.content, EVERY_PATTERN_AVAILABLE, ctx.params.patternId),
});
