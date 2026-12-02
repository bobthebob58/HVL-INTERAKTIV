/**
 * learningDesign — the preview's sample learning design (D-184): each activity's phase and outcomes, a course with its
 * learning outcomes, the planner's matrix with a gap and untagged activities, the content bank, and the mappe's
 * activities, criteria and word count.
 *
 * Why: NFR-008's reviewer should see the studio's planner, the content bank and the mappe filled in, without a
 * database. The course code and outcomes are made up.
 * Spec: NFR-008
 * Invariants:
 *   - Phases come from the activities' samples (./activities.mjs), so the planner, the bank and the activity pages
 *     agree; every value passes the API contract's schemas (tools/web-preview/test/routeTable.test.mjs).
 * Collaborators: ./activities.mjs, ./people.mjs, ./sampleAnswers.mjs.
 * Tests: tools/web-preview/test/routeTable.test.mjs
 */
import { ACTIVITIES, activityById } from './activities.mjs';
import { ownerOf } from './people.mjs';

/** The sample course. */
export const COURSE_CODE = 'PED1001';

/** The course's learning outcomes. */
export const OUTCOMES = [
  { text: 'Kan forklare korleis undervegsvurdering støttar læring.', category: 'kunnskap' },
  { text: 'Kan planleggje før-, under- og etterarbeid rundt ei samling.', category: 'ferdigheiter' },
  { text: 'Kan grunngje val av læringsaktivitetar for studentar.', category: 'generell-kompetanse' },
];

const PHASES = ['forarbeid', 'underveis', 'etterarbeid'];
const UPDATED = '2026-11-30T10:10:00.000Z';

/**
 * An activity's learning design.
 * @param {string} contentId - The activity.
 * @returns {object | undefined} The `GET /api/content/:contentId/learning-design` answer, or none.
 */
export function learningDesignOf(contentId) {
  const activity = activityById(contentId);
  if (!activity) return undefined;
  if (!activity.phase) return { outcomes: [], updatedAt: null };
  return {
    phase: activity.phase,
    courseCode: COURSE_CODE,
    outcomes: OUTCOMES.slice(0, 2),
    rationale: 'Studentane møter omgrepa før samlinga, så tida saman kan gå til drøfting.',
    ...(activity.estimatedStudentMinutes
      ? { estimatedStudentMinutes: activity.estimatedStudentMinutes }
      : {}),
    ...(activity.learnerPurpose ? { learnerPurpose: activity.learnerPurpose } : {}),
    updatedAt: UPDATED,
  };
}

/** An activity as the planner names it. */
const cellItem = (activity) => ({
  contentId: activity.id,
  title: activity.title,
  status: activity.status,
  language: activity.language,
});

/** The planner's matrix for the sample course. */
export const PLANNER = {
  courseCode: COURSE_CODE,
  phases: PHASES,
  rows: OUTCOMES.map((outcome, index) => ({
    outcome,
    cells: PHASES.map((phase) => ({
      phase,
      activities: index < 2 ? ACTIVITIES.filter((each) => each.phase === phase).map(cellItem) : [],
    })),
  })),
  gaps: [{ kind: 'no-etterarbeid', outcome: OUTCOMES[2] }],
  untagged: ACTIVITIES.filter((each) => !each.phase).map((each) => ({
    ...cellItem(each),
    missing: ['phase'],
  })),
  moreActivities: false,
};

/** The content bank: the activities shared with HVL, by their owners. */
export const BANK = {
  items: ACTIVITIES.filter((each) => each.visibility === 'organisation').map((each) => ({
    contentId: each.id,
    title: each.title,
    mainLibrary: each.mainLibrary,
    language: each.language,
    ...(each.phase ? { phase: each.phase } : {}),
    ...(each.learnerPurpose ? { learnerPurpose: each.learnerPurpose } : {}),
    ...(each.estimatedStudentMinutes ? { estimatedStudentMinutes: each.estimatedStudentMinutes } : {}),
    outcomes: OUTCOMES.slice(0, 1),
    ownerName: ownerOf(each).displayName,
    updatedAt: each.updatedAt,
    listedAt: each.publishedAt ?? each.updatedAt,
  })),
};

/**
 * Whether an activity is listed in the content bank.
 * @param {string} contentId - The activity.
 * @returns {{ listedAt: string | null, eligible: boolean }} The `GET /api/content/:contentId/bank` answer.
 */
export function bankListingOf(contentId) {
  const activity = activityById(contentId);
  return {
    listedAt: activity?.visibility === 'organisation' ? (activity.publishedAt ?? null) : null,
    eligible: activity?.status === 'published',
  };
}

/** The mappe's activities. */
export const MAPPE_ACTIVITIES = {
  items: ACTIVITIES.filter((each) => each.role === 'owner').map((each) => ({
    contentId: each.id,
    title: each.title,
    mainLibrary: each.mainLibrary,
    status: each.status,
    language: each.language,
    ...(each.phase ? { phase: each.phase, courseCode: COURSE_CODE } : {}),
    updatedAt: each.updatedAt,
  })),
};

/** The mappe's criteria. */
export const MAPPE_CRITERIA = {
  defaultSet: 'hvl-mappe',
  sets: [
    {
      id: 'hvl-mappe',
      title: {
        nn: 'Pedagogisk mappe ved HVL',
        nb: 'Pedagogisk mappe ved HVL',
        en: 'Teaching portfolio at HVL',
      },
      wordLimit: 3000,
      attachmentLimit: 5,
      limitsToVerify: true,
    },
  ],
};

/** The mappe's word count, as `POST /api/mappe/preview` answers it. */
export const MAPPE_PREVIEW = {
  criteriaSet: 'hvl-mappe',
  words: 1240,
  wordLimit: 3000,
  attachments: 3,
  attachmentLimit: 5,
  overLimit: false,
};
