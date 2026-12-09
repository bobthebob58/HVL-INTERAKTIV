/**
 * contentArchiveRoutes — `GET /api/archived-content`, `GET /api/content/:contentId/canvas-courses`,
 * `POST /api/content/:contentId/archive` and `POST …/restore`: archiving instead of deleting (PROD-016).
 *
 * Why: an activity is archived, hidden at once and restorable for 30 days, then removed (D-181). The owner finds it
 *      again under «Arkivert» (Archived); before archiving, the question names how many Canvas courses
 *      will show «Ikkje tilgjengeleg» (Not available). Only the owner or an admin may archive, restore or
 *      ask the count.
 * Spec: PROD-016, H5P-006, DATA-007, DOC-012
 * Auth: portal — a signed-in author (Feide session), with the CSRF token on the POSTs (checked by the authentication
 *   middleware). An ltik is 401 and a portal learner 403 (`requirePortalAuthor`); an LTI launch never grants admin.
 * Errors: 401 `hvl:unauthenticated`, `hvl:session-expired`, `hvl:ltik-invalid`, `hvl:csrf-invalid`; 403
 *   `error.forbidden` (a learner) and `hvl:owner-only` (a co-author, or a colleague who may view it); 404
 *   `hvl:activity-unavailable` (unknown, not viewable, or already in the other state, D-066); 409
 *   `hvl:content-changed` (a save or a publish still runs after 30 s, or the lease was lost).
 * Invariants:
 *   - Who asks is checked before the activity: archive and the count need someone who may view it (404 otherwise)
 *     and who owns it or is an admin (403 `hvl:owner-only`); ./../../content/ContentArchiver.ts checks the same
 *     again under the write lock, and decides restore, whose activity no list shows.
 *   - The archived list is the person's own, within its 30 days; the count is a number only
 *     (../../content/archivedContent.ts).
 *   - Registered with full paths below `/api`; the routes have no body. Every route here is listed in
 *     packages/api-contract/src/routes/archiveRoutes.ts (DOC-012).
 * Collaborators: ./apiRouter.ts (mounts it), ../../content/ContentArchiver.ts, ../../content/archivedContent.ts,
 *   ../../content/contentAccess.ts, ../../learningDesign/http/studioPrincipal.ts, @hvl-interaktiv/api-contract.
 * Tests: apps/server/test/http/api/archiveRoutes.int.test.ts, apps/server/test/http/api/apiDocs.int.test.ts
 */
import type { CanvasCourseCount } from '@hvl-interaktiv/api-contract';
import { Router, type Request, type Response } from 'express';
import type { Principal } from '../../auth/Principal.js';
import type { ArchiveActor, ContentArchiving } from '../../content/ContentArchiver.js';
import { viewableContent } from '../../content/contentAccess.js';
import { archivedContentOf, canvasCourseCount } from '../../content/archivedContent.js';
import type { ContentAccessRepository } from '../../h5p/permissions/ContentAccessRepository.js';
import type { Database } from '../../infra/prismaClient.js';
import { requirePortalAuthor } from '../../learningDesign/http/studioPrincipal.js';
import { learningDesignError } from '../learningDesignErrors.js';
import { pathParam } from '../routeParams.js';

/** What the archive routes are built from. */
export interface ContentArchiveRouteDeps {
  readonly db: Database;
  readonly access: ContentAccessRepository;
  readonly archiver: ContentArchiving;
  /** The time now, for the 30 days of the archived list. */
  readonly clock: () => Date;
}

/** The archive's actor: the person, and whether they hold the admin role from a Feide login. */
const actorOf = (principal: Principal): ArchiveActor => ({
  userId: principal.userId,
  admin: principal.roles.includes('admin'),
});

/**
 * Builds the archive routes.
 * @param deps - The database, the activity facts, the archiver (the write lock of the publish flow) and the clock.
 * @returns A router to mount at `/api`.
 * @spec PROD-016
 */
export function contentArchiveRoutes(deps: ContentArchiveRouteDeps): Router {
  const router = Router();
  /** The live activity the person may view and owns, or any one for an admin. */
  const owned = async (req: Request, res: Response) => {
    const principal = requirePortalAuthor(res);
    const { facts, role } = await viewableContent(deps.access, principal, pathParam(req, 'contentId'));
    const actor = actorOf(principal);
    // SECURITY: only the owner or an admin archives, restores or learns where the activity is placed (D-181).
    if (role !== 'owner' && !actor.admin) throw learningDesignError('hvl:owner-only');
    return { contentId: facts.contentId, actor };
  };

  router.get('/archived-content', async (_req, res) => {
    const principal = requirePortalAuthor(res);
    res.json(await archivedContentOf(deps.db, principal.userId, deps.clock()));
  });

  router.get('/content/:contentId/canvas-courses', async (req, res) => {
    const { contentId } = await owned(req, res);
    res.json({ count: await canvasCourseCount(deps.db, contentId) } satisfies CanvasCourseCount);
  });

  router.post('/content/:contentId/archive', async (req, res) => {
    const { contentId, actor } = await owned(req, res);
    await deps.archiver.archive(contentId, actor);
    res.status(204).end();
  });

  router.post('/content/:contentId/restore', async (req, res) => {
    const principal = requirePortalAuthor(res);
    // WHY: an archived activity has no facts to view; the archiver reads it and decides who may restore it.
    await deps.archiver.restore(pathParam(req, 'contentId'), actorOf(principal));
    res.status(204).end();
  });
  return router;
}
