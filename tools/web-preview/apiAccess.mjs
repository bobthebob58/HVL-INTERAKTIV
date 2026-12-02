/**
 * apiAccess — who a preview request acts for, and the refusal the real server would give it before any answer
 * (D-184): sign-in, a Canvas launch's token scope, the route's role, and the Innsikt routes' own-page header.
 *
 * Why: NFR-008's pages must show the same states as with the real server (signed out, not allowed, not from Canvas)
 *      without one. The rules are the server's own where they can be: its token scope (apps/server/src/lti/
 *      ltikScope.ts) and its own-page check of the Innsikt routes (apps/server/src/insight/http/insightRoutes.ts).
 * Spec: NFR-008
 * Invariants:
 *   - A request with an `Authorization` header acts only for the Canvas persona its token names, never for the
 *     cookie's; an unknown token is 401 on every route, as an expired launch is on the server.
 *   - Signed out: 401 on every route that needs sign-in. A student on an author's route and a teacher on an
 *     administrator's: 403. A Canvas persona reaches only what the server's token scope lists for its launch: its own
 *     activity, never a list, a save outside the player or another activity.
 *   - The Innsikt routes answer only a fetch that carries `x-hvli-request: fetch` and whose fetch metadata, where
 *     sent, says same-origin; otherwise 403, as the server answers (D-146).
 * Collaborators: ./apiAnswers.mjs, ./personas.mjs, ./routeTable.mjs, apps/server/src/lti/ltikScope.ts.
 * Tests: tools/web-preview/test/webClient.test.mjs, tools/web-preview/test/serverParity.test.mjs
 */
import { ltikScopeAllows } from '../../apps/server/src/lti/ltikScope.ts';
import { PERSONAS, canvasChoiceOf, choiceOf } from './personas.mjs';
import { AUTHOR_ONLY } from './routeTable.mjs';
import { CANVAS_ACTIVITY } from './samples/activities.mjs';

/** The launch a Canvas persona's token continues: a resource link to the sample activity. */
const CANVAS_LAUNCH = { messageType: 'LtiResourceLinkRequest', contentId: CANVAS_ACTIVITY.id };

/** The routes that answer only the pages' own fetches (the server's `isOwnPageFetch`). */
const OWN_PAGE_ONLY = new Set(['getInsight', 'getInsightContexts', 'exportInsightCsv', 'getInsightFindings']);

/**
 * Who a request acts for.
 * @param {import('node:http').IncomingMessage} req - The request.
 * @returns {{ persona: string, locale: string, place: 'portal' | 'canvas' } | { invalid: true } | undefined} A
 *   Canvas persona by its token, a portal persona by the cookie, an unknown token, or no one.
 */
export function whoOf(req) {
  const authorization = req.headers.authorization;
  if (authorization !== undefined) {
    const choice = canvasChoiceOf(/^Bearer (\S+)$/.exec(authorization)?.[1]);
    return choice ? { ...choice, place: 'canvas' } : { invalid: true };
  }
  const choice = choiceOf(req.headers.cookie);
  return choice && choice.persona !== 'signedOut' ? { ...choice, place: 'portal' } : undefined;
}

/** Whether a request is one of our pages' own fetches, as the server's Innsikt routes judge it. */
const isOwnPageFetch = (headers) =>
  headers['x-hvli-request'] === 'fetch' &&
  [undefined, 'same-origin'].includes(headers['sec-fetch-site']) &&
  [undefined, 'cors', 'same-origin'].includes(headers['sec-fetch-mode']) &&
  [undefined, 'empty'].includes(headers['sec-fetch-dest']);

/**
 * The refusal a route gives this request before any answer.
 * @param {{ operationId: string, auth: string }} route - The route of the API list.
 * @param {ReturnType<typeof whoOf>} who - Who the request acts for.
 * @param {import('node:http').IncomingMessage} req - The request, for its method and headers.
 * @param {string} path - The request's path, from `/api`.
 * @returns {[number, string, string] | undefined} `[status, errorCode, messageKey]`, or none.
 */
export function accessRefusal(route, who, req, path) {
  if (who?.invalid) return [401, 'hvl:ltik-invalid', 'error.ltikInvalid'];
  if (route.auth === 'none') return undefined;
  if (!who) return [401, 'hvl:unauthenticated', 'error.unauthenticated'];
  const roles = PERSONAS[who.persona].roles;
  const forbidden = [403, 'error.forbidden', 'error.forbidden'];
  // WHY: the server's own list of what a launch's token may reach (D-130), with the sample launch's activity.
  if (who.place === 'canvas' && !ltikScopeAllows(CANVAS_LAUNCH, req.method ?? 'GET', path)) {
    return [403, 'hvl:not-from-canvas', 'error.notFromCanvas'];
  }
  if (who.place === 'portal' && route.auth === 'lti') return forbidden;
  if (route.auth === 'admin' && !roles.includes('admin')) return forbidden;
  if (route.auth === 'portal' && !roles.includes('author')) return forbidden;
  if (AUTHOR_ONLY.has(route.operationId) && !roles.includes('author')) return forbidden;
  if (OWN_PAGE_ONLY.has(route.operationId) && !isOwnPageFetch(req.headers)) return forbidden;
  return undefined;
}
