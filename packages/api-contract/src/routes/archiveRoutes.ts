/**
 * archiveRoutes — the registry of the archive routes under `/api`: archive, restore, the owner's archived list and the
 * Canvas course count the «Arkiver» question names.
 *
 * Why: an activity is archived instead of deleted, hidden at once and restorable for 30 days (PROD-016, D-181). Only
 *      its owner or an admin may archive or restore it, on the portal: an LTI launch never grants admin, and the
 *      start page that lists the archive is a portal page.
 * Spec: DOC-012, PROD-016
 * Invariants:
 *   - `path` is below `/api`, in Express form; every `:name` has a schema in `params`. A malformed `contentId` is 404
 *     like an unknown one (D-066).
 *   - The routes have no body; the CSRF token is checked on the two POSTs as on every unsafe portal request.
 *   - Every schema a route names is listed in ./archiveSchemaNames.ts.
 * Collaborators: ./routeResponses.ts, ./archiveSchemaNames.ts, ../apiRoutes.ts, ../archive.ts,
 *   apps/server/src/http/api/contentArchiveRoutes.ts.
 * Tests: packages/api-contract/test/openApi.test.ts, apps/server/test/http/api/apiDocs.int.test.ts,
 *   apps/server/test/http/api/archiveRoutes.int.test.ts
 */
import type { ApiRoute } from '../apiRouteTypes.js';
import { archivedContentListSchema, canvasCourseCountSchema } from '../archive.js';
import { contentParams, failure, unauthenticated, unavailable } from './routeResponses.js';

const forbidden = failure(
  '`error.forbidden`: a learner. Or `hvl:owner-only`: only the owner or an admin may.',
);
const notArchivable = failure(
  '`hvl:activity-unavailable`: unknown (also a malformed ID), not viewable (D-066), or already in the other state.',
);
const busy = failure(
  '`hvl:content-changed`: a save or a publish of the activity is still running after 30 s.',
);

/** The archive routes, in the order of the OpenAPI document. */
export const ARCHIVE_ROUTES = [
  {
    operationId: 'listArchivedContent',
    method: 'get',
    path: '/archived-content',
    auth: 'portal',
    summary:
      "The person's own archived activities, the latest first, with the date each will be removed (PROD-016).",
    responses: {
      200: { description: 'The archived activities.', schema: archivedContentListSchema },
      401: unauthenticated,
      403: failure('`error.forbidden`: a learner.'),
    },
  },
  {
    operationId: 'countCanvasCourses',
    method: 'get',
    path: '/content/:contentId/canvas-courses',
    auth: 'portal',
    summary: 'In how many Canvas courses the activity is placed, for the «Arkiver» question (PROD-016).',
    params: contentParams,
    responses: {
      200: { description: 'The number of courses; never a course name.', schema: canvasCourseCountSchema },
      401: unauthenticated,
      403: forbidden,
      404: unavailable,
    },
  },
  {
    operationId: 'archiveContent',
    method: 'post',
    path: '/content/:contentId/archive',
    auth: 'portal',
    summary:
      'Archives a live activity: hidden everywhere at once, restorable for 30 days, then removed (PROD-016).',
    params: contentParams,
    responses: {
      204: { description: 'Archived and audited (`content.archive`).' },
      401: unauthenticated,
      403: forbidden,
      404: notArchivable,
      409: busy,
    },
  },
  {
    operationId: 'restoreContent',
    method: 'post',
    path: '/content/:contentId/restore',
    auth: 'portal',
    summary: 'Restores an archived activity exactly as it was, published or draft (PROD-016).',
    params: contentParams,
    responses: {
      204: { description: 'Restored and audited (`content.restore`).' },
      401: unauthenticated,
      403: forbidden,
      404: notArchivable,
      409: busy,
    },
  },
] as const satisfies readonly ApiRoute[];
