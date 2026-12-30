/**
 * contentRoutes — loads, saves, copies and deletes an activity.
 *
 * Why: the editor page (in the portal and in Canvas) loads an activity's parameters, saves what the author
 *      built and can delete it; «Lagre som ny versjon» (Save as new version) saves the edit as a copy
 *      (PROD-013, D-093). All rules (the ten types, the sub-content policy, sanitising, the permission
 *      matrix, the learner-state check) live in HvlH5PEditor, the permission system and the duplicator; the
 *      routes only check the shape of the request and use the actor's account view.
 * Spec: H5P-002, H5P-006, SEC-003, SEC-008, PROD-002, PROD-003, PROD-013
 * Auth: either — the portal session with the CSRF token, or an ltik (Canvas); the copy route is portal only.
 * Invariants:
 *   - Only `author` and `admin` reach save, delete and parameters. The download of a package is a route of its own
 *     (./packageDownloadRoutes.ts), decided by the permission system.
 *   - A save body is `{ library: string, params: { params: object, metadata: object },
 *     confirmLearnerStateReset?: boolean }`, else 400; a new activity (POST) has no learner state, so there the
 *     flag changes nothing. Parameters or metadata past the limits for one activity are 400
 *     `hvl:content-too-large` before anything reads them (./contentSaveBodies.ts, D-126).
 *   - New activities are counted per person before the body is read; past the limit the answer is 429
 *     `hvl:rate-limited` with `Retry-After` and nothing is stored (../h5pRouteLimits.ts, D-128).
 *   - With a save gate (createApp always passes one), a save of an existing activity by someone who may edit runs
 *     through it: under the activity's write lock, a published activity meets the publish gate on what the editor
 *     will store; an error without an acknowledgement younger than 14 days is 409 `hvl:published-save-blocked` with
 *     the findings, and nothing is saved (D-074). When another save or a publish holds the lock for longer than its
 *     30-second wait, or the save's lease is no longer its own when it confirms it (D-179), the answer is 409
 *     `hvl:content-changed` and nothing is saved; the editor then shows its "try again" text, which keeps the
 *     author's unsaved work.
 *   - Then the editor's learner-state check (D-093): a structural edit while anyone but the saver has saved
 *     progress is 409 `hvl:learner-state-reset-needed` (no counts) and nothing is saved, unless the body says
 *     `confirmLearnerStateReset: true`; a structural save that goes through deletes the activity's learner state
 *     and raises `H5PContent.version`; a changed answer key raises it too, with the state kept (D-137). The 409 is
 *     `{ success: false, errorCode, httpStatusCode: 409, message }`; from Canvas (an ltik) its message offers reset
 *     or cancel only (../../learningDesign/safeEditing/resetNeededWording.ts). The editor page's save choice
 *     (`editorSaveChoice.js`, its texts from ../../learningDesign/safeEditing/saveChoiceMessages.ts) answers it by
 *     sending the same PUT body again with `confirmLearnerStateReset: true`, or, in the portal, by posting
 *     `JSON.parse(content.params)` to the copy route.
 *   - An activity that needs a library that is not installed is 409 `hvl:activity-libraries-missing` when it is loaded,
 *     saved or copied, before anything is stored (../../h5p/libraries/neededLibraries.ts). A save whose own content type
 *     is the missing library is 400 `hvl:library-not-installed` instead (../../h5p/saveAdmission.ts).
 *   - A save whose form names a file that no longer exists is stored and answered with
 *     `lostFiles: [{ message, path }]`, the pieces without their file in the author's language, also at each later save
 *     of the same form; a save that has every file answers `{ contentId }` alone (H5P-006).
 *   - `POST /content/:contentId/copy` with `{ params: object, metadata: object, library?: string }` (what H5P's
 *     editor gives as `content.params`, and its `content.library`) saves the edit as a new private draft linked to
 *     the activity, which stays untouched, and answers 201 `{ contentId }`; the copy keeps the source's library
 *     unless `library` is an installed minor version of it (D-093); a `library` that is not a string is 400.
 *     Portal only: an ltik is 401 `hvl:unauthenticated` (D-098), a portal learner 403; the duplicator's
 *     refusals pass through (404 `hvl:activity-unavailable`, 403 `hvl:duplicate-not-allowed`, 409
 *     `hvl:copy-files-gone` with the pieces without a file as `lostFiles`, 429
 *     `hvl:rate-limited` past the person's copy limit, with `Retry-After` as the duplicate route sends it,
 *     the editor's 4xx, 500 `hvl:duplicate-failed`).
 *   - With an archiver (createApp always passes one), a delete by someone who may delete (the owner or an admin)
 *     archives the activity under its write lock, with an audit event; nothing is removed at once, and a save to an
 *     archived activity is refused and changes nothing (D-181, D-117). Without one there is no delete route.
 * Collaborators: ../../h5p/HvlH5PEditor.ts, ../../h5p/lostFiles.ts, ../../h5p/lostFileMessages.ts,
 *   ../requestBodies.ts, ./contentSaveBodies.ts, Lumi's H5PAjaxEndpoint,
 *   ../../content/PublishedSaveGate.ts, ../../content/ContentArchiver.ts,
 *   ../../learningDesign/collaboration/ContentDuplicator.ts,
 *   ../../learningDesign/collaboration/CopyRateLimit.ts, ../../learningDesign/http/studioPrincipal.ts.
 * Tests: apps/server/test/http/contentSave.int.test.ts, apps/server/test/content/publishedSave.int.test.ts,
 *   apps/server/test/content/saveRace.int.test.ts, apps/server/test/learningDesign/safeEditing/safeEditing.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/saveAsCopy.int.test.ts,
 *   apps/server/test/content/deleteRace.int.test.ts,
 *   apps/server/test/http/lostFiles.int.test.ts
 */
import { ContentPermission } from '@lumieducation/h5p-server';
import { Router, type RequestHandler, type Response } from 'express';
import type { ContentArchiving } from '../../content/ContentArchiver.js';
import type { ContentSaveGate } from '../../content/PublishedSaveGate.js';
import { asAccountUser } from '../../h5p/HvlH5pUser.js';
import { lostFileMessages } from '../../h5p/lostFileMessages.js';
import { trackLostFiles, type LostFile } from '../../h5p/lostFiles.js';
import type { ContentDuplicator } from '../../learningDesign/collaboration/ContentDuplicator.js';
import { retryAfterOf } from '../../learningDesign/collaboration/CopyRateLimit.js';
import { requirePortalAuthor } from '../../learningDesign/http/studioPrincipal.js';
import { inWordsOfSaver } from '../../learningDesign/safeEditing/resetNeededWording.js';
import { HttpError } from '../HttpError.js';
import { requireActor, requireRole } from '../h5pLocals.js';
import type { H5pRouteDeps } from '../h5pRouteDeps.js';
import { refuseWhenLimited } from '../h5pRouteLimits.js';
import { jsonBody } from '../requestBodies.js';
import { contentIdParam } from '../routeParams.js';
import { editedContent, saveRequest } from './contentSaveBodies.js';

/** The H5P routes' dependencies, with the publish gate for saves (D-074). */
export interface ContentRouteDeps extends H5pRouteDeps {
  /** Runs the publish gate on saves of published activities; absent in H5P-only tests. */
  readonly saveGate?: ContentSaveGate;
  /** Saves «Lagre som ny versjon» as a copy (createApp passes the studio's duplicator); absent, no copy route. */
  readonly duplicator?: Pick<ContentDuplicator, 'saveAsCopy'>;
  /** Archives an activity under the write lock, with an audit event (D-181); absent, no delete route. */
  readonly archiver?: ContentArchiving;
}

/**
 * Builds the content routes.
 * @param deps - Editor, AJAX endpoint, permission system and, from createApp, the save gate and the duplicator.
 * @returns A router for `/params/:contentId`, `/content`, `/content/:contentId` and `/content/:contentId/copy`.
 */
export function contentRoutes(deps: ContentRouteDeps): Router {
  const router = Router();
  const authorsOnly = requireRole('author', 'admin');
  /** Runs a save and gives its answer: the activity's ID and, when files are gone, which pieces are without one. */
  const savedAnswer = async (res: Response, save: () => Promise<string>) => {
    const lost: LostFile[] = [];
    const contentId = await trackLostFiles(lost, save);
    const lostFiles = lostFileMessages(lost, requireActor(res).locale, deps.pieceTitle);
    return lostFiles.length > 0 ? { contentId, lostFiles } : { contentId };
  };

  router.get('/params/:contentId', authorsOnly, async (req, res) => {
    const user = asAccountUser(requireActor(res));
    res.json(await deps.ajax.getContentParameters(contentIdParam(req), user));
  });

  // SECURITY: counted before the body is read, so a request past the limit costs no parsing or saving (D-128).
  const countCreation: RequestHandler = async (_req, res, next) => {
    refuseWhenLimited(await deps.limits?.creations.take(requireActor(res).accountId), res);
    next();
  };
  router.post('/content', authorsOnly, countCreation, ...jsonBody, async (req, res) => {
    const user = asAccountUser(requireActor(res));
    const { library, params, metadata } = saveRequest(req.body);
    const save = () => deps.editor.saveOrUpdateContent(undefined, params, metadata, library, user);
    res.status(201).json(await savedAnswer(res, save));
  });

  router.put('/content/:contentId', authorsOnly, ...jsonBody, async (req, res) => {
    const actor = requireActor(res);
    const user = asAccountUser(actor);
    const { library, params, metadata, choice } = saveRequest(req.body);
    const id = contentIdParam(req);
    // WHY: Canvas has no «Lagre som ny versjon» (D-098), so its 409 does not offer one.
    const write = () =>
      deps.editor
        .saveOrUpdateContent(id, params, metadata, library, user, choice)
        .catch((error: unknown) => Promise.reject(inWordsOfSaver(error, actor)));
    const gate = deps.saveGate;
    // WHY: only someone who may edit learns the gate's findings or holds the lock; anyone else meets the editor's 403.
    const mayEdit =
      gate !== undefined && (await deps.permissions.checkForContent(user, ContentPermission.Edit, id));
    const submitted = { mainLibrary: library, params, metadata, locale: actor.locale };
    res.json(await savedAnswer(res, () => (gate && mayEdit ? gate.save(id, submitted, write) : write())));
  });

  const duplicator = deps.duplicator;
  // SECURITY: «Lagre som ny versjon» is a portal action; in Canvas the dialog offers reset or cancel (D-098). The
  // check runs before the body is read; the CSRF token was checked by the authentication middleware.
  const portalAuthorsOnly: RequestHandler = (_req, res, next) => {
    requirePortalAuthor(res);
    next();
  };
  if (duplicator) {
    router.post('/content/:contentId/copy', portalAuthorsOnly, ...jsonBody, async (req, res) => {
      const { params, metadata } = editedContent(req.body);
      const library: unknown = (req.body as Record<string, unknown>).library;
      if (library !== undefined && typeof library !== 'string') throw new HttpError(400, 'error.badRequest');
      const id = contentIdParam(req);
      const copying = duplicator.saveAsCopy(id, params, metadata, requireActor(res), library);
      const { contentId } = await copying.catch((error: unknown) => {
        // WHY: past the per-person copy limit the editor page, like any client, learns when to try again (D-092).
        const retryAfter = retryAfterOf(error);
        if (retryAfter !== undefined) res.set('Retry-After', String(retryAfter));
        throw error;
      });
      res.status(201).json({ contentId });
    });
  }

  const { archiver } = deps;
  if (archiver) {
    // SPEC-DEVIATION: D-181 — a delete archives the activity; the removal job removes it 30 days later (PROD-016).
    router.delete('/content/:contentId', authorsOnly, async (req, res) => {
      const actor = requireActor(res);
      const id = contentIdParam(req);
      // WHY: as for a save, only someone who may delete (the owner or an admin) reaches the lock; anyone else is 403.
      if (!(await deps.permissions.checkForContent(asAccountUser(actor), ContentPermission.Delete, id))) {
        throw new HttpError(403, 'error.forbidden');
      }
      await archiver.archive(id, { userId: actor.accountId, admin: actor.role === 'admin' });
      res.status(204).end();
    });
  }

  return router;
}
