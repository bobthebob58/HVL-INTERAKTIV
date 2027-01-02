/**
 * h5pAuthenticate — the `authenticate` middleware the H5P router takes (./h5pLocals.ts): turns the
 * request's `Principal` into the H5P actor, with the request's token for H5P's URLs.
 *
 * Why: the H5P routes take their authenticator as an argument, so tests can pass their own; this is the
 *      one the server passes (../server/createApp.ts). Every H5P route reads
 *      the actor from `res.locals.h5pActor`, which only this middleware sets, from the principal that
 *      ../auth/requestPrincipal.ts resolved (D-053, D-058).
 * Spec: H5P-007, H5P-006, LTI-003, AUTH-003
 * Invariants:
 *   - No principal → no actor, and the request goes on: each route answers it. The player and editor pages send the
 *     browser to Feide login (PROD-004), the other routes answer 401 (./h5pLocals.ts).
 *   - The actor's `urlToken` is the token this request authenticated with (ltik or CSRF), nothing else.
 * Collaborators: ../auth/requestPrincipal.ts, ../auth/principalToH5pActor.ts, ./createH5pRouter.ts,
 *   ./h5pLocals.ts.
 * Tests: apps/server/test/http/h5pAuthenticate.int.test.ts
 */
import type { NextFunction, Request, Response } from 'express';
import { principalOf } from '../auth/principalLocals.js';
import { principalToH5pActor } from '../auth/principalToH5pActor.js';
import { urlTokenOf } from '../auth/requestPrincipal.js';
import type { Authenticate } from './h5pLocals.js';

/**
 * The H5P router's authenticator.
 * @returns Middleware that sets `res.locals.h5pActor` from the principal.
 */
export function h5pAuthenticate(): Authenticate {
  return (_req: Request, res: Response, next: NextFunction): void => {
    const principal = principalOf(res);
    if (principal) res.locals.h5pActor = principalToH5pActor(principal, urlTokenOf(res));
    next();
  };
}
