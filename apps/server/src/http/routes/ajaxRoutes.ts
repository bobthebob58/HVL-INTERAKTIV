/**
 * ajaxRoutes — the H5P editor's AJAX endpoint: content types, library data, translations, uploads.
 *
 * Why: the H5P editor client talks to one `ajax?action=…` URL. Only authors and admins use the editor; the
 *      answers go through Lumi's H5PAjaxEndpoint on our HvlH5PEditor, so the ten-type list, the upload checks
 *      and the Hub refusal apply. Uploads arrive as files that keep their extension (D-043) and are checked
 *      first here, so the author learns the actual reason when a file is refused.
 * Spec: H5P-002, H5P-006, SEC-001, SEC-002, SEC-003, SEC-005
 * Invariants:
 *   - Only `author` and `admin` reach these routes (learners get 403).
 *   - The language is the actor's, or a supported `language` query value; never free text.
 *   - Every temporary upload folder is removed after the request, whatever happens.
 *   - An author's file uploads and package imports are counted before the body is read; past a limit the answer is
 *     429 `hvl:rate-limited` with `Retry-After` (../h5pRouteLimits.ts, D-120).
 *   - `action=filter` is the editor's second request after a package upload: it sends the uploaded content back
 *     to be fitted, as multipart form data with the one field `libraryParameters` (../multipartTextField.ts,
 *     D-195); an urlencoded form is read too. It is the one action Lumi's endpoint does not answer: the content
 *     is checked, held to the limits for one activity and cleaned as an upload's is, and answered in Lumi's
 *     form (./contentSaveBodies.ts, ../../h5p/editorFormReads.ts; D-124, D-126).
 *   - A request names exactly one action that Lumi's endpoint knows for its method; any other is 400 before a
 *     body is read. Lumi answers an unknown POST action with status 500, which a signed-in author could raise,
 *     and have logged as a server fault, at will (D-142).
 *   - An upload is handled inside `scanningFor(accountId, …)`, so the malware scan knows whose files it scans and
 *     hands its turns out person by person (../../security/malware/scanOwner.ts, D-143).
 * Collaborators: ../multipartUpload.ts, ../multipartTextField.ts, ../requestBodies.ts, ../h5pLocals.ts,
 *   ../h5pRouteLimits.ts, ./contentSaveBodies.ts, ../../security/malware/scanOwner.ts, Lumi's H5PAjaxEndpoint.
 * Tests: apps/server/test/http/ajax.int.test.ts, apps/server/test/http/editorUpload.int.test.ts,
 *   apps/server/test/http/uploadLimits.int.test.ts, apps/server/test/http/contentBudget.int.test.ts,
 *   apps/server/test/http/uploadedContentFilter.int.test.ts, apps/server/e2e/importPackage.e2e.test.ts
 */
import { Router, type Request, type RequestHandler, type Response } from 'express';
import { fitUploadedContent } from '../../h5p/editorFormReads.js';
import { MAX_FILE_SIZE } from '../../h5p/H5pConfigFactory.js';
import { asAccountUser } from '../../h5p/HvlH5pUser.js';
import { isLocale, t, type Locale } from '../../i18n/translate.js';
import { scanningFor } from '../../security/malware/scanOwner.js';
import { HttpError } from '../HttpError.js';
import { requireActor, requireRole } from '../h5pLocals.js';
import type { H5pRouteDeps } from '../h5pRouteDeps.js';
import { refuseWhenLimited } from '../h5pRouteLimits.js';
import { isMultipartForm, readMultipartField } from '../multipartTextField.js';
import { readMultipart } from '../multipartUpload.js';
import { formBody } from '../requestBodies.js';
import { filterRequest } from './contentSaveBodies.js';

const editorLanguage = (req: Request, res: Response): Locale => {
  const asked = typeof req.query.language === 'string' ? req.query.language : '';
  return isLocale(asked) ? asked : requireActor(res).locale;
};

const queryString = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);

/** The largest `libraryParameters` field of `action=filter`, in bytes: the limit of the urlencoded form too. */
const FILTER_FIELD_BYTES = 20 * 1024 * 1024;

/** The body of `action=filter`: the form data H5P's editor sends after an upload, or an urlencoded form. */
const filterBody = async (req: Request): Promise<unknown> =>
  isMultipartForm(req)
    ? { libraryParameters: await readMultipartField(req, 'libraryParameters', FILTER_FIELD_BYTES) }
    : req.body;

/** The actions Lumi's H5PAjaxEndpoint knows (`getAjax`, `postAjax`), by method. */
const KNOWN_ACTIONS: Readonly<Record<string, ReadonlySet<string>>> = {
  GET: new Set(['content-type-cache', 'content-hub-metadata-cache', 'libraries']),
  POST: new Set([
    'libraries',
    'translations',
    'files',
    'filter',
    'library-install',
    'library-upload',
    'get-content',
  ]),
};

/** Refuses a request whose `action` is missing, given twice or unknown to Lumi, before its body is read. */
const knownAction: RequestHandler = (req, _res, next) => {
  const action = queryString(req.query.action);
  // WHY: a request error, not the server fault Lumi's status 500 for an unknown POST action would be logged as.
  if (action === undefined || !KNOWN_ACTIONS[req.method]?.has(action))
    throw new HttpError(400, 'error.badRequest');
  next();
};

/** File and package uploads are multipart and read by ../multipartUpload.ts, never by a form parser. */
const isUpload = (req: Request): boolean =>
  ['files', 'library-upload'].includes(queryString(req.query.action) ?? '');

const unlessUpload = (handlers: RequestHandler[]): RequestHandler[] =>
  handlers.map((handler) => (req, res, next) => (isUpload(req) ? next() : handler(req, res, next)));

/**
 * Runs the file checks on an uploaded file before Lumi does.
 * @param deps - The checks (`fileSanitizers`).
 * @param file - The uploaded file's path.
 * @throws RejectedUploadError with the reason, e.g. `upload.file.svgNotAccepted` for an SVG (SEC-001).
 */
async function sanitizeFirst(deps: H5pRouteDeps, file: string): Promise<void> {
  // WHY: Lumi reports any failure of these checks as "upload-validation-error"; running them first keeps our reason.
  for (const sanitizer of deps.fileSanitizers) await sanitizer.sanitize(file);
}

/** Messages for the libraries an admin's import installed or updated (Lumi asks for them by these IDs). */
const libraryMessages =
  (locale: Locale) =>
  (id: string, replacements: Record<string, unknown>): string =>
    t(
      id === 'updated-libraries' ? 'h5p.librariesUpdated' : 'h5p.librariesInstalled',
      { count: Number(replacements.count) || 0 },
      locale,
    );

/**
 * Builds the AJAX routes.
 * @param deps - Editor, AJAX endpoint and sanitisers.
 * @returns A router for `GET /ajax` and `POST /ajax`.
 */
export function ajaxRoutes(deps: H5pRouteDeps): Router {
  const router = Router();
  const editorOnly = requireRole('author', 'admin');

  router.get('/ajax', editorOnly, knownAction, async (req, res) => {
    const { action, machineName, majorVersion, minorVersion } = req.query;
    const user = asAccountUser(requireActor(res));
    const result = await deps.ajax.getAjax(
      queryString(action) ?? '',
      queryString(machineName),
      queryString(majorVersion),
      queryString(minorVersion),
      editorLanguage(req, res),
      user,
    );
    res.json(result);
  });

  router.post('/ajax', editorOnly, knownAction, ...unlessUpload(formBody('20mb')), async (req, res) => {
    const action = queryString(req.query.action) ?? '';
    const user = asAccountUser(requireActor(res));
    const language = editorLanguage(req, res);
    if (action === 'filter') {
      // SECURITY: the editor builds its form from this answer. Lumi's own reads the content unchecked; ours gives
      // it the checks and the cleaning of an upload (D-195, D-124).
      const sent = filterRequest(await filterBody(req));
      res.json({ success: true, data: await fitUploadedContent(deps.editor, sent) });
      return;
    }
    if (!isUpload(req)) {
      const id = queryString(req.query.id);
      res.json(await deps.ajax.postAjax(action, req.body as never, language, user, undefined, id));
      return;
    }
    const isFile = action === 'files';
    const { accountId } = requireActor(res);
    // SECURITY: counted before the body is read, so a request past the limit costs no disk, scan or unpacking.
    refuseWhenLimited(await (isFile ? deps.limits?.uploads : deps.limits?.imports)?.take(accountId), res);
    const upload = await readMultipart(req, {
      fileField: isFile ? 'file' : 'h5p',
      maxFileSize: MAX_FILE_SIZE,
    });
    try {
      if (!upload.file) throw new HttpError(400, 'error.badRequest');
      if (isFile) {
        await sanitizeFirst(deps, upload.file.tempFilePath);
        const { fields, file } = upload;
        const stored = () => deps.ajax.postAjax('files', fields as never, language, user, file);
        res.json(await scanningFor(accountId, stored));
      } else {
        const messages = libraryMessages(language);
        const imported = () =>
          deps.ajax.postAjax(
            'library-upload',
            {} as never,
            language,
            user,
            undefined,
            undefined,
            messages,
            upload.file,
          );
        res.json(await scanningFor(accountId, imported));
      }
    } finally {
      await upload.cleanup();
    }
  });
  return router;
}
