/**
 * adminRoutes — `GET /api/admin/content`, `POST /api/admin/content/:contentId/owner` and `GET /api/admin/people`: the
 * admin page's list of every activity, the hand-over and the people search that picks the new owner.
 *
 * Why: an admin sees who owns what and hands an activity over when a teacher leaves HVL (PROD-017, D-182, Q27);
 *      archiving and restoring use the archive routes (./contentArchiveRoutes.ts), which admins may call.
 * Spec: PROD-017, DOC-012
 * Auth: admin — a portal session with the admin role from a Feide login, with the CSRF token on the POST (checked by
 *   the authentication middleware). An ltik is 401, anyone else 403 (../../admin/adminPrincipal.ts).
 * Errors: 401 `hvl:unauthenticated`, `hvl:session-expired`, `hvl:csrf-invalid`; 403 `error.forbidden`; 400
 *   `error.badRequest` and `hvl:owner-not-eligible`; 404 `hvl:activity-unavailable`; 409 `hvl:content-changed`;
 *   429 `hvl:rate-limited` with `Retry-After` (the people search's per-person limit).
 * Invariants:
 *   - Who asks is checked first, then the query or the body, so someone who is not an admin learns nothing from a 400.
 *   - PRIVACY: the people search is the co-author search's own (D-090): findable staff only, `{ userId, displayName }`,
 *     and its query is never logged, audited or echoed.
 *   - Registered with full paths below `/api`; every route here is listed in
 *     packages/api-contract/src/routes/adminRoutes.ts (DOC-012).
 * Collaborators: ./apiRouter.ts (mounts it), ./apiBodies.ts, ../../admin/adminPrincipal.ts,
 *   ../../admin/adminContentList.ts, ../../admin/ContentHandOver.ts,
 *   ../../learningDesign/collaboration/PeopleDirectory.ts, @hvl-interaktiv/api-contract.
 * Tests: apps/server/test/http/api/adminRoutes.int.test.ts,
 *   apps/server/test/http/api/adminHandOver.int.test.ts, apps/server/test/http/api/apiDocs.int.test.ts
 */
import {
  adminContentQuerySchema,
  handOverRequestSchema,
  peopleQuerySchema,
  type PeopleSearchResponse,
} from '@hvl-interaktiv/api-contract';
import { Router } from 'express';
import { adminContentPage } from '../../admin/adminContentList.js';
import { requirePortalAdmin } from '../../admin/adminPrincipal.js';
import type { ContentHandOver } from '../../admin/ContentHandOver.js';
import type { Clock } from '../../content/publishingDeps.js';
import type { Database } from '../../infra/prismaClient.js';
import type { PeopleDirectory } from '../../learningDesign/collaboration/PeopleDirectory.js';
import { learningDesignError } from '../learningDesignErrors.js';
import { pathParam } from '../routeParams.js';
import { apiJson, parseBody } from './apiBodies.js';

/** What the admin routes are built from. */
export interface AdminRouteDeps {
  readonly db: Database;
  readonly clock: Clock;
  readonly handOver: Pick<ContentHandOver, 'handOver'>;
  readonly people: Pick<PeopleDirectory, 'search'>;
}

/**
 * Builds the admin routes.
 * @param deps - The database, the clock, the hand-over and the people directory.
 * @returns A router to mount at `/api`.
 * @spec PROD-017
 */
export function adminRoutes(deps: AdminRouteDeps): Router {
  const router = Router();

  router.get('/admin/content', async (req, res) => {
    requirePortalAdmin(res);
    res.json(await adminContentPage(deps.db, parseBody(adminContentQuerySchema, { ...req.query })));
  });

  // WHY: the body is one user ID.
  router.post('/admin/content/:contentId/owner', apiJson('1kb'), async (req, res) => {
    const admin = requirePortalAdmin(res);
    const { userId } = parseBody(handOverRequestSchema, req.body);
    res.json(await deps.handOver.handOver(pathParam(req, 'contentId'), userId, admin.userId));
  });

  router.get('/admin/people', async (req, res) => {
    const admin = requirePortalAdmin(res);
    const { q } = parseBody(peopleQuerySchema, { ...req.query });
    const outcome = await deps.people.search(admin.userId, q, deps.clock());
    if (outcome.kind === 'limited') {
      res.set('Retry-After', String(outcome.retryAfterSeconds));
      throw learningDesignError('hvl:rate-limited');
    }
    res.json({ people: [...outcome.people] } satisfies PeopleSearchResponse);
  });
  return router;
}
