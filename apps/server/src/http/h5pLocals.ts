/**
 * h5pLocals — where the authenticated actor lives on a request, and how routes require it.
 *
 * Why: the H5P router takes an `authenticate` middleware that puts the actor on `res.locals` (in the app,
 *      ./h5pAuthenticate.ts maps the principal that ../auth/requestPrincipal.ts found), and every route that needs a
 *      person reads it through `requireActor`, which answers 401 when nobody is signed in. Error messages use the
 *      actor's language, else the principal's (routes outside `/h5p`, PROD-012).
 * Spec: H5P-006, AUTH-003, PROD-012
 * Invariants:
 *   - Routes never trust request data for identity; only `authenticate` sets `res.locals.h5pActor`.
 *   - A session cookie whose session is over changes one thing only: the 401 says `hvl:session-expired`.
 *   - `requireRole` answers 403 for a signed-in person without one of the roles.
 * Collaborators: ./createH5pRouter.ts, ./h5pAuthenticate.ts, ./h5pErrorHandler.ts, ../h5p/HvlH5pUser.ts,
 *   ../auth/principalLocals.ts, ../auth/session/portalSessionMiddleware.ts (`hadStaleSessionCookie`), ./authErrors.ts.
 * Tests: apps/server/test/http/router.int.test.ts, apps/server/test/http/h5pAuthenticate.int.test.ts,
 *   apps/server/test/http/api/contentSharingRoutes.int.test.ts, apps/server/test/web/webAppDeadCookie.int.test.ts
 */
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { principalOf } from '../auth/principalLocals.js';
import { hadStaleSessionCookie } from '../auth/session/portalSessionMiddleware.js';
import type { H5pRole, HvlH5pActor } from '../h5p/HvlH5pUser.js';
import { DEFAULT_LOCALE, type Locale } from '../i18n/translate.js';
import { authError } from './authErrors.js';
import { HttpError } from './HttpError.js';

/** Middleware that sets `res.locals.h5pActor` to the person behind a request (./h5pAuthenticate.ts). */
export type Authenticate = RequestHandler;

/**
 * The authenticated actor of a request.
 * @param res - The response whose locals `authenticate` filled.
 * @returns The actor.
 * @throws HttpError 401 when nobody is signed in: `hvl:session-expired` when the request came with the cookie of a
 *   session that is over.
 */
export function requireActor(res: Response): HvlH5pActor {
  const actor = res.locals.h5pActor as HvlH5pActor | undefined;
  if (!actor) {
    // WHY: say why the request is refused, so the page can ask the person to log in again (AUTH-003).
    if (hadStaleSessionCookie(res)) throw authError('hvl:session-expired');
    throw new HttpError(401, 'error.unauthenticated');
  }
  return actor;
}

/**
 * The language for messages: the H5P actor's, else the principal's (routes outside `/h5p`, such as `/api`), or
 * Nynorsk when nobody is signed in.
 * @param res - The response.
 * @returns A supported locale.
 */
export const localeOf = (res: Response): Locale =>
  (res.locals.h5pActor as HvlH5pActor | undefined)?.locale ?? principalOf(res)?.locale ?? DEFAULT_LOCALE;

/**
 * Middleware that lets only signed-in people with one of the roles through.
 * @param roles - Allowed roles.
 * @returns Express middleware.
 */
export const requireRole =
  (...roles: H5pRole[]): RequestHandler =>
  (_req: Request, res: Response, next: NextFunction) => {
    const actor = requireActor(res);
    if (!roles.includes(actor.role)) throw new HttpError(403, 'error.forbidden');
    next();
  };
