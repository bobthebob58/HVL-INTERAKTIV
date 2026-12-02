/**
 * activities — the preview's sample activities (D-184): one of each of the ten content types, drafts and published,
 * owned and co-authored, one in English, one copied from another, and two archived; each with its learning design.
 *
 * Why: NFR-008's reviewer should see the start page, the activity pages and the studio's views as they look in use,
 *      without a database. The figures are made up and name no real person.
 * Spec: NFR-008
 * Invariants:
 *   - IDs are fixed UUIDs, so links and tests stay the same; every value passes the API contract's schemas
 *     (tools/web-preview/test/routeTable.test.mjs).
 *   - Only the ten authorable content types (CLAUDE.md §1).
 * Collaborators: ./sampleAnswers.mjs, ./learningDesign.mjs, ../personas.mjs.
 * Tests: tools/web-preview/test/routeTable.test.mjs, tools/web-preview/test/webClient.test.mjs
 */

/** The sample ID with the given number. */
const id = (n) => `5a7e0c11-0000-4000-8000-${String(n).padStart(12, '0')}`;

/** A day of November 2026, at ten past ten UTC. */
const day = (d) => `2026-11-${String(d).padStart(2, '0')}T10:10:00.000Z`;

/** The sample activities, newest change first. */
export const ACTIVITIES = [
  {
    id: id(1),
    title: 'Celler og vev',
    mainLibrary: 'H5P.QuestionSet',
    status: 'published',
    visibility: 'organisation',
    updatedAt: day(30),
    publishedAt: day(28),
    role: 'owner',
    language: 'nn',
    estimatedStudentMinutes: 15,
    learnerPurpose: 'Du øver på omgrepa vi brukar på samlinga.',
    phase: 'forarbeid',
  },
  {
    id: id(2),
    title: 'Fotosyntesen på fem minutt',
    mainLibrary: 'H5P.InteractiveVideo',
    status: 'published',
    visibility: 'private',
    updatedAt: day(27),
    publishedAt: day(20),
    role: 'owner',
    language: 'nn',
    estimatedStudentMinutes: 10,
    phase: 'forarbeid',
  },
  {
    id: id(3),
    title: 'Kva er undervegsvurdering?',
    mainLibrary: 'H5P.MultiChoice',
    status: 'draft',
    visibility: 'private',
    updatedAt: day(26),
    publishedAt: null,
    role: 'owner',
    language: 'nn',
  },
  {
    id: id(4),
    title: 'Planlegg ei god samling',
    mainLibrary: 'H5P.InteractiveBook',
    status: 'published',
    visibility: 'organisation',
    updatedAt: day(24),
    publishedAt: day(22),
    role: 'coAuthor',
    language: 'nn',
    phase: 'underveis',
  },
  {
    id: id(5),
    title: 'Omgrep i læringsdesign',
    mainLibrary: 'H5P.DragText',
    status: 'published',
    visibility: 'private',
    updatedAt: day(21),
    publishedAt: day(21),
    role: 'owner',
    language: 'nn',
    phase: 'underveis',
  },
  {
    id: id(6),
    title: 'Fyll inn: tilbakemelding som fremjar læring',
    mainLibrary: 'H5P.Blanks',
    status: 'draft',
    visibility: 'private',
    updatedAt: day(19),
    publishedAt: null,
    role: 'owner',
    language: 'nn',
  },
  {
    id: id(7),
    title: 'Laboratoriet: finn sikringsutstyret',
    mainLibrary: 'H5P.ImageHotspots',
    status: 'published',
    visibility: 'private',
    updatedAt: day(17),
    publishedAt: day(16),
    role: 'owner',
    language: 'nn',
    phase: 'etterarbeid',
  },
  {
    id: id(8),
    title: 'Samlingsbasert undervisning: før, under og etter',
    mainLibrary: 'H5P.CoursePresentation',
    status: 'published',
    visibility: 'feide',
    updatedAt: day(14),
    publishedAt: day(12),
    role: 'owner',
    language: 'nn',
  },
  {
    id: id(9),
    title: 'Feedback that moves learning forward',
    mainLibrary: 'H5P.Column',
    status: 'draft',
    visibility: 'private',
    updatedAt: day(11),
    publishedAt: null,
    role: 'coAuthor',
    language: 'en',
  },
  {
    id: id(10),
    title: 'Vegval i praksis: ein vanskeleg samtale',
    mainLibrary: 'H5P.BranchingScenario',
    status: 'published',
    visibility: 'private',
    updatedAt: day(9),
    publishedAt: day(9),
    role: 'owner',
    language: 'nn',
    phase: 'etterarbeid',
    sourceContentId: id(90),
    sourceTitle: 'Ein vanskeleg samtale',
    sourceAuthorName: 'Siri Berg',
  },
];

/** The activity the Canvas personas open: the Question Set, which has Innsikt figures. */
export const CANVAS_ACTIVITY = ACTIVITIES[0];

/** The sample archived activities, with the day each will be removed. */
export const ARCHIVED = [
  {
    id: id(11),
    title: 'Gammal quiz om celledeling',
    archivedAt: day(25),
    removeAfter: '2026-12-25T10:10:00.000Z',
  },
  { id: id(12), title: 'Utkast: lesesirkel', archivedAt: day(10), removeAfter: '2026-12-10T10:10:00.000Z' },
];

/** The fields `GET /api/content` lists for an activity (the API's `ContentSummary`). */
const SUMMARY_KEYS = [
  'id',
  'title',
  'mainLibrary',
  'status',
  'visibility',
  'updatedAt',
  'publishedAt',
  'role',
  'language',
  'estimatedStudentMinutes',
  'learnerPurpose',
];

/**
 * An activity as `GET /api/content` lists it.
 * @param {object} activity - A sample activity.
 * @returns {object} Only the summary's fields.
 */
export const summaryOf = (activity) =>
  Object.fromEntries(
    SUMMARY_KEYS.filter((key) => activity[key] !== undefined).map((key) => [key, activity[key]]),
  );

/**
 * The sample activity with an ID.
 * @param {string} contentId - The ID from the address.
 * @returns {object | undefined} The activity, or none.
 */
export const activityById = (contentId) => ACTIVITIES.find((activity) => activity.id === contentId);
