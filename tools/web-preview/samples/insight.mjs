/**
 * insight — the preview's sample «Innsikt» figures and scores to Canvas (D-184): enough learners in the portal and in
 * one Canvas course to show numbers, one small group shown as «< 5» (INS-006), first and latest attempts, a common
 * wrong answer, and the gradebook's counts.
 *
 * Why: NFR-008's reviewer should see the Innsikt tab and «Poeng til Canvas» with figures; the real system needs at
 * least five learners before it shows any, which a review rarely has.
 * Spec: NFR-008
 * Invariants:
 *   - PRIVACY: aggregates only, with k = 5: a shown count is 0 or 5 or more, and a group of 1 to 4 is hidden, as the
 *     server does (INS-006, D-106). No learner, name or answer text from a person appears.
 *   - The periods start at midnight in Oslo, 7, 14 or 30 whole days back, so no view reads as shortened.
 *   - Every value passes the API contract's schemas (tools/web-preview/test/routeTable.test.mjs).
 * Collaborators: ./activities.mjs, ./sampleAnswers.mjs, ./sampleFiles.mjs (the CSV, with the server's builder).
 * Tests: tools/web-preview/test/routeTable.test.mjs, tools/web-preview/test/sampleData.test.mjs,
 *   tools/web-preview/test/webPreview.browser.int.test.mjs
 */
import { activityById } from './activities.mjs';

const K = 5;
// PRIVACY: a group of 1 to 4 is hidden; 0 is shown, as the server shows it (D-106).
const count = (value) => (value > 0 && value < K ? { suppressed: true } : { suppressed: false, value });
const share = (value) => ({ suppressed: false, value });
const HIDDEN = { suppressed: true };

/** The sample views end at midnight in Oslo on 1 December 2026; the server's views end at the latest midnight. */
const PERIOD_END = '2026-11-30T23:00:00.000Z';

/** Where each period starts, at midnight in Oslo: 7, 14 and 30 whole days back, and the autumn semester's start. */
const PERIOD_STARTS = {
  '7d': '2026-11-23T23:00:00.000Z',
  '14d': '2026-11-16T23:00:00.000Z',
  '30d': '2026-10-31T23:00:00.000Z',
  semester: '2026-07-31T22:00:00.000Z',
};

/** The sample Canvas course, as `<platformId>:<contextId>`. */
export const CANVAS_CONTEXT = {
  key: '0c0ffee0-0000-4000-8000-000000000001:emne-ped1001',
  label: 'PED1001 Haust 2026',
};

/** The contexts the Innsikt tab offers in the portal. */
export const INSIGHT_CONTEXTS = { contexts: [{ key: 'portal', label: null }, CANVAS_CONTEXT] };

/** The questions of the sample Question Set. */
const ITEMS = [
  {
    item: 'q1',
    library: 'H5P.MultiChoice',
    questionText: 'Kva er ei celle?',
    n: 24,
    first: 0.58,
    latest: 0.83,
  },
  {
    item: 'q2',
    library: 'H5P.MultiChoice',
    questionText: 'Kva gjer mitokondria?',
    n: 22,
    first: 0.41,
    latest: 0.73,
  },
  {
    item: 'q3',
    library: 'H5P.MultiChoice',
    questionText: 'Planteceller har cellevegg.',
    n: 21,
    first: 0.9,
    latest: 0.95,
  },
  { item: 'q4', library: 'H5P.Blanks', questionText: 'Fyll inn: vev er …', n: 4, first: null, latest: null },
];

/**
 * The Innsikt view of an activity.
 * @param {string} contentId - The activity.
 * @param {{ period?: string | null, context?: string | null }} query - The view's period and context.
 * @returns {object | undefined} The `GET /api/content/:contentId/insight` answer, or none.
 */
export function insightOf(contentId, query) {
  const activity = activityById(contentId);
  if (!activity) return undefined;
  const period = ['7d', '14d', '30d', 'semester'].includes(query.period ?? '') ? query.period : '7d';
  const inCanvas = query.context === CANVAS_CONTEXT.key;
  const isQuiz = activity.mainLibrary === 'H5P.QuestionSet';
  return {
    scope: {
      contentId,
      contentVersion: 2,
      currentVersion: 2,
      context: inCanvas ? CANVAS_CONTEXT : { key: 'portal', label: null },
      period,
      periodStart: PERIOD_STARTS[period],
      periodEnd: PERIOD_END,
      k: K,
    },
    activity: { mainLibrary: activity.mainLibrary, sendsLearningData: true, sendsRootResult: isQuiz },
    participation: {
      started: count(26),
      completed: isQuiz ? count(19) : null,
      completionRate: isQuiz ? share(inCanvas ? 0.63 : 0.73) : null,
      completionBase: isQuiz ? (inCanvas ? 'course' : 'started') : null,
      courseLearners: inCanvas ? count(30) : null,
      medianMinutesOnTask: { suppressed: false, value: 12.5 },
      medianAttempts: isQuiz ? { suppressed: false, value: 1.5 } : null,
    },
    items: isQuiz
      ? ITEMS.map(({ item, library, questionText, n, first, latest }) => ({
          item,
          library,
          questionText,
          learners: count(n),
          firstCorrect: n < K ? HIDDEN : share(first),
          latestCorrect: n < K ? HIDDEN : share(latest),
        }))
      : [],
    misconceptions: isQuiz ? [MITOCHONDRIA] : [],
    videoEngagement: null,
    branching: null,
  };
}

/** A common wrong answer to the second question. */
const MITOCHONDRIA = {
  kind: 'choice',
  item: 'q2',
  questionText: 'Kva gjer mitokondria?',
  learners: count(22),
  options: [
    { index: 0, text: 'Lagar energi til cella', correct: true, feedback: null, learners: count(9) },
    {
      index: 1,
      text: 'Lagrar arvestoffet',
      correct: false,
      feedback: 'Det gjer cellekjernen.',
      learners: count(8),
    },
    { index: 2, text: 'Byggjer protein', correct: false, feedback: null, learners: count(5) },
  ],
  noAnswer: count(0),
};

/**
 * The scores sent to Canvas's gradebook for an activity.
 * @param {string} contentId - The activity.
 * @returns {object} The `GET /api/content/:contentId/grade-sync` answer.
 */
export const gradeSyncOf = (contentId) => ({
  contentId,
  placements: [
    {
      placementId: '0c0ffee0-0000-4000-8000-000000000011',
      platformName: 'Canvas',
      contextLabel: CANVAS_CONTEXT.label,
      graded: true,
      attemptPolicy: 'best',
      masteryThreshold: null,
      counts: { sent: 24, pending: 2, failed: 1, orphaned: 0 },
    },
  ],
});
