/**
 * adminPrincipal — the guard of the admin page's routes: a person signed in on the portal with the admin role.
 *
 * Why: the admin page shows every activity and its owner's name and hands activities over (PROD-017, D-182). The admin
 *      role comes only from a Feide login whose ID is in `ADMIN_FEIDE_IDS` (AUTH-002); an LTI launch never grants it.
 * Spec: PROD-017, AUTH-002
 * Invariants:
 *   - Nobody signed in, or an ltik, is 401 `hvl:unauthenticated`; a portal session without the admin role is 403
 *     `error.forbidden`. An admin who is not an author (roles `learner` and `admin`) passes.
 * Collaborators: ../auth/principalLocals.ts, ../http/api/adminRoutes.ts.
 * Tests: apps/server/test/http/api/adminRoutes.int.test.ts,
 *   apps/server/test/http/api/adminHandOver.int.test.ts
 */
import type { Response } from 'express';
import type { Principal } from '../auth/Principal.js';
import { requirePrincipal } from '../auth/principalLocals.js';
import { authError } from '../http/authErrors.js';
import { HttpError } from '../http/HttpError.js';

/**
 * The principal of an admin route.
 * @param res - The response, with the principal the authentication middleware set.
 * @returns The admin, signed in on the portal.
 * @throws HttpError 401 `hvl:unauthenticated` when nobody is signed in or the request came with an ltik; 403
 *   `error.forbidden` for anyone without the admin role.
 * @spec PROD-017
 */
export function requirePortalAdmin(res: Response): Principal {
  const principal = requirePrincipal(res);
  // SECURITY: an LTI launch never grants admin (AUTH-002), so the admin page is never reachable from Canvas.
  if (principal.mode !== 'portal') throw authError('hvl:unauthenticated');
  if (!principal.roles.includes('admin')) throw new HttpError(403, 'error.forbidden');
  return principal;
}
