/**
 * sampleAnswers — the preview's answer to each route that reads (D-184): the persona's own view of the sample
 * activities, people, learning design, mappe, archive, admin list, Innsikt and scores to Canvas.
 *
 * Why: NFR-008's reviewer should see each page as its persona would: a teacher their activities, a student in the
 *      portal none of their own, an administrator every activity, a Canvas teacher the launch's course. The answers
 *      follow the contract's schemas (packages/api-contract), which a test checks one by one.
 * Spec: NFR-008
 * Invariants:
 *   - An answer reads only the samples and the request's parsed parameters and query; it never reads a body.
 *   - A Canvas persona sees only the launch's activity; ./apiAnswers.mjs refuses any other (403), as the server does.
 *   - Each function returns the answer body, or `undefined` for «not found» (404).
 * Collaborators: ./apiAnswers.mjs, ./samples/*.mjs, ./personas.mjs.
 * Tests: tools/web-preview/test/routeTable.test.mjs, tools/web-preview/test/webClient.test.mjs
 */
import { ADMIN_CONTENT_PAGE_SIZE } from '../../packages/api-contract/src/index.ts';
import findingTexts from '../../apps/server/src/validation/locales/nn.json' with { type: 'json' };
import findingTextsNb from '../../apps/server/src/validation/locales/nb.json' with { type: 'json' };
import findingTextsEn from '../../apps/server/src/validation/locales/en.json' with { type: 'json' };
import { PERSONAS } from './personas.mjs';
import { ACTIVITIES, ARCHIVED, summaryOf } from './samples/activities.mjs';
import { CANVAS_CONTEXT, INSIGHT_CONTEXTS, gradeSyncOf, insightOf } from './samples/insight.mjs';
import {
  BANK,
  COURSE_CODE,
  MAPPE_ACTIVITIES,
  MAPPE_CRITERIA,
  MAPPE_PREVIEW,
  OUTCOMES,
  PLANNER,
  bankListingOf,
  learningDesignOf,
} from './samples/learningDesign.mjs';
import { SELF, coAuthorsOf, ownerOf, searchPeople } from './samples/people.mjs';

const FINDING_TEXTS = { nn: findingTexts, nb: findingTextsNb, en: findingTextsEn };

/** Whether the request's persona may author. */
const isAuthor = (ctx) => PERSONAS[ctx.who.persona].roles.includes('author');

/** The sample's one accessibility finding: the draft multiple choice question has an image without a text. */
const findingsOf = (ctx) =>
  ctx.activity.mainLibrary === 'H5P.MultiChoice'
    ? [
        {
          ruleId: 'V-IMG-ALT',
          severity: 'error',
          requirement: 'UD-021',
          path: 'media.type.params.alt',
          message: FINDING_TEXTS[ctx.locale]['V-IMG-ALT'].missing,
          acknowledgement: null,
        },
      ]
    : [];

/** An activity as a person who may not edit it sees it: a student in the portal or in Canvas. */
const asLearner = (activity) => ({ ...summaryOf(activity), role: null, mayEdit: false, mayPublish: false });

/** An activity with its copy source, as the server names it. */
const detailOf = (activity) => ({
  ...summaryOf(activity),
  mayEdit: true,
  mayPublish: true,
  ...(activity.sourceContentId
    ? {
        sourceContentId: activity.sourceContentId,
        sourceTitle: activity.sourceTitle,
        sourceAuthorName: activity.sourceAuthorName,
      }
    : {}),
});

/** Every activity, archived ones last, as the administrator's list shows them. */
const ADMIN_ITEMS = [
  ...ACTIVITIES.map((activity) => ({
    id: activity.id,
    title: activity.title,
    ownerName: ownerOf(activity).displayName,
    status: activity.status,
    archivedAt: null,
    removeAfter: null,
    updatedAt: activity.updatedAt,
  })),
  ...ARCHIVED.map((archived) => ({
    ...archived,
    ownerName: SELF.displayName,
    status: 'draft',
    updatedAt: archived.archivedAt,
  })),
];

/** The administrator's list, filtered by title or owner, one page. */
function adminPage(ctx) {
  const text = (ctx.query.q ?? '').toLocaleLowerCase('nn');
  const found = ADMIN_ITEMS.filter((item) =>
    [item.title, item.ownerName ?? ''].some((field) => field.toLocaleLowerCase('nn').includes(text)),
  );
  const page = ctx.query.page ?? 1;
  const start = (page - 1) * ADMIN_CONTENT_PAGE_SIZE;
  return {
    items: found.slice(start, start + ADMIN_CONTENT_PAGE_SIZE),
    page,
    pageSize: ADMIN_CONTENT_PAGE_SIZE,
    total: found.length,
  };
}

/**
 * The answer of each sample and read-only route, by `operationId`.
 * Each takes `{ who, locale, activity, params, query }` and returns the body, or `undefined` for 404.
 */
export const SAMPLE_ANSWERS = Object.freeze({
  getMe: (ctx) => ({
    kind: ctx.who.place === 'canvas' ? 'lti' : 'portal',
    locale: ctx.locale,
    roles: [...PERSONAS[ctx.who.persona].roles],
    dismissedNotices: [],
  }),
  listContent: (ctx) => ({
    items: ctx.who.place === 'portal' && isAuthor(ctx) ? ACTIVITIES.map(summaryOf) : [],
  }),
  getContent: (ctx) => {
    if (isAuthor(ctx)) return detailOf(ctx.activity);
    const shared = ctx.activity.status === 'published' && ctx.activity.visibility !== 'private';
    return ctx.who.place === 'canvas' || shared ? asLearner(ctx.activity) : undefined;
  },
  getFindings: (ctx) => ({ updatedAt: ctx.activity.updatedAt, findings: findingsOf(ctx) }),
  getLearningDesign: (ctx) => learningDesignOf(ctx.activity.id),
  getCourseCodeSuggestions: () => ({ inUse: [COURSE_CODE], fromCanvas: ['PED1002'] }),
  getCourseOutcomes: (ctx) => ({
    courseCode: ctx.query.courseCode,
    outcomes: ctx.query.courseCode === COURSE_CODE ? OUTCOMES : [],
  }),
  getPlanner: (ctx) =>
    ctx.query.courseCode === COURSE_CODE
      ? PLANNER
      : { ...PLANNER, courseCode: ctx.query.courseCode, rows: [], gaps: [] },
  searchPeople: (ctx) => ({ people: searchPeople(ctx.query.q) }),
  listCoAuthors: (ctx) => coAuthorsOf(ctx.activity.role),
  getBankListing: (ctx) => bankListingOf(ctx.activity.id),
  getBank: () => BANK,
  getMappeActivities: () => MAPPE_ACTIVITIES,
  getMappeCriteriaSets: () => MAPPE_CRITERIA,
  previewMappe: () => MAPPE_PREVIEW,
  listArchivedContent: () => ({ items: ARCHIVED }),
  countCanvasCourses: (ctx) => ({ count: ctx.activity.status === 'published' ? 2 : 0 }),
  listAllContent: adminPage,
  searchPeopleAsAdmin: (ctx) => ({ people: searchPeople(ctx.query.q) }),
  getInsight: (ctx) =>
    insightOf(ctx.activity.id, {
      period: ctx.query.period,
      context: ctx.who.place === 'canvas' ? CANVAS_CONTEXT.key : ctx.query.context,
    }),
  getInsightContexts: (ctx) =>
    ctx.who.place === 'canvas' ? { contexts: [CANVAS_CONTEXT] } : INSIGHT_CONTEXTS,
  getInsightFindings: (ctx) => ({ updatedAt: ctx.activity.updatedAt, findings: [] }),
  getGradeSyncStatus: (ctx) => gradeSyncOf(ctx.activity.id),
});
