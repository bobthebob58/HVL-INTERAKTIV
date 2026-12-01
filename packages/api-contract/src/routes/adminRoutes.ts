/**
 * adminRoutes — the registry of the admin page's routes under `/api`: the list of every activity, the hand-over and
 * the people search an admin uses to pick the new owner.
 *
 * Why: the admin page (PROD-017, D-182) lists every activity with its owner, hands an activity over and restores
 *      archived ones; archiving and restoring use the archive routes (./archiveRoutes.ts), which admins may call.
 * Spec: DOC-012, PROD-017
 * Invariants:
 *   - `auth` is `admin`: a portal session with the admin role from a Feide login; an LTI caller is 401 and anyone
 *     else 403, before the query or the body is read.
 *   - `path` is below `/api`, in Express form; a malformed `contentId` is 404 like an unknown one (D-066).
 *   - Every schema a route names is listed in ./adminSchemaNames.ts; the people search's are in
 *     ./collaborationSchemaNames.ts.
 * Collaborators: ./routeResponses.ts, ./adminSchemaNames.ts, ../apiRoutes.ts, ../admin.ts, ../collaboration.ts,
 *   apps/server/src/http/api/adminRoutes.ts.
 * Tests: packages/api-contract/test/adminSchemas.test.ts, apps/server/test/http/api/apiDocs.int.test.ts,
 *   apps/server/test/http/api/adminRoutes.int.test.ts,
 *   apps/server/test/http/api/adminHandOver.int.test.ts
 */
import {
  adminContentPageSchema,
  adminContentQuerySchema,
  handOverRequestSchema,
  handOverResponseSchema,
} from '../admin.js';
import type { ApiRoute } from '../apiRouteTypes.js';
import { peopleQuerySchema, peopleSearchResponseSchema } from '../collaboration.js';
import { contentParams, failure, unauthenticated } from './routeResponses.js';

const notAdmin = failure('`error.forbidden`: the person is not an admin.');

/** The admin page's routes, in the order of the OpenAPI document. */
export const ADMIN_ROUTES = [
  {
    operationId: 'listAllContent',
    method: 'get',
    path: '/admin/content',
    auth: 'admin',
    summary:
      'Every activity with its owner’s name, state and last change, newest change first, 50 a page (PROD-017).',
    query: adminContentQuerySchema,
    responses: {
      200: { description: 'One page, and the total.', schema: adminContentPageSchema },
      400: failure('`error.badRequest`: the search or the page is not one the schema takes.'),
      401: unauthenticated,
      403: notAdmin,
    },
  },
  {
    operationId: 'handOverContent',
    method: 'post',
    path: '/admin/content/:contentId/owner',
    auth: 'admin',
    summary:
      'Hands an activity over to findable HVL staff: the previous owner loses it, the bank listing ends (PROD-017).',
    params: contentParams,
    body: handOverRequestSchema,
    responses: {
      200: {
        description: 'Handed over and audited (`content.owner.change`).',
        schema: handOverResponseSchema,
      },
      400: failure(
        '`error.badRequest`, or `hvl:owner-not-eligible`: not findable HVL staff (D-090), or the owner already.',
      ),
      401: unauthenticated,
      403: notAdmin,
      404: failure('`hvl:activity-unavailable`: unknown, also a malformed ID.'),
      409: failure('`hvl:content-changed`: a save or a publish of the activity is still running after 30 s.'),
    },
  },
  {
    operationId: 'searchPeopleAsAdmin',
    method: 'get',
    path: '/admin/people',
    auth: 'admin',
    summary:
      'Findable HVL staff by name or Feide ID, as the co-author search finds them, for a hand-over (D-182).',
    query: peopleQuerySchema,
    responses: {
      200: { description: 'At most 10 people.', schema: peopleSearchResponseSchema },
      400: failure('`error.badRequest`: the query is missing, repeated, too short or too long.'),
      401: unauthenticated,
      403: notAdmin,
      429: failure('`hvl:rate-limited`: too many searches; `Retry-After` says when to try again.'),
    },
  },
] as const satisfies readonly ApiRoute[];
