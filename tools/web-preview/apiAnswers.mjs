/**
 * apiAnswers — the preview's `/api/*`: finds the route of the API list a request names, applies the route's sign-in
 * rule for the persona the request carries, and answers from the samples, a sample file, or a refusal (D-184).
 *
 * Why: NFR-008's pages must show the same states as with the real server (signed out, not allowed, not found, a
 *      refused save) without one. The routes, their parameters and their queries come from the contract
 *      (packages/api-contract), so the preview checks a request as the server's schemas would.
 * Spec: NFR-008
 * Invariants:
 *   - Reads no request body and logs nothing: the answer depends only on the method, the path, the query, the
 *     headers ./apiAccess.mjs reads (a Canvas persona's launch token, the own-page header) and the preview's cookie.
 *   - Who may ask is ./apiAccess.mjs's rule, the server's own where it can be.
 *   - `HEAD` reads as `GET` and one trailing slash is ignored, as the server's router does; an unknown activity is
 *     the server's 404 `hvl:activity-unavailable`.
 *   - Every error is the contract's error shape with a message in the persona's language; every answer is
 *     `no-store`, like the server's.
 * Collaborators: ./apiAccess.mjs, ./routeTable.mjs, ./sampleAnswers.mjs, ./sampleFiles.mjs, ./studioAnswers.mjs,
 *   ./personas.mjs, ./previewServer.mjs, apps/server/src/i18n/translate.ts.
 * Tests: tools/web-preview/test/routeTable.test.mjs, tools/web-preview/test/webClient.test.mjs,
 *   tools/web-preview/test/serverParity.test.mjs, tools/web-preview/test/sampleData.test.mjs
 */
import { API_ROUTES } from '../../packages/api-contract/src/index.ts';
import { t } from '../../apps/server/src/i18n/translate.ts';
import { accessRefusal, whoOf } from './apiAccess.mjs';
import { choiceOf } from './personas.mjs';
import { textsOf } from './previewTexts.mjs';
import { PREVIEW_READ_ONLY_CODE, ROUTE_KINDS } from './routeTable.mjs';
import { SAMPLE_ANSWERS } from './sampleAnswers.mjs';
import { SAMPLE_FILES } from './sampleFiles.mjs';
import { ARCHIVED, activityById } from './samples/activities.mjs';
import { STUDIO_ANSWERS } from './studioAnswers.mjs';

/** Each route with a pattern for its path below `/api`. */
const COMPILED = API_ROUTES.map((route) => {
  const names = [];
  const source = route.path.replace(/:(\w+)/g, (_match, name) => {
    names.push(name);
    return '([^/]+)';
  });
  return { route, names, pattern: new RegExp(`^${source}$`) };
});

/** The route a method and path name, with the path's parameters. */
function routeOf(method, path) {
  for (const { route, names, pattern } of COMPILED) {
    const verb = method === 'HEAD' ? 'get' : method.toLowerCase();
    const match = route.method === verb ? pattern.exec(path) : null;
    if (!match) continue;
    try {
      return {
        route,
        params: Object.fromEntries(names.map((name, i) => [name, decodeURIComponent(match[i + 1])])),
      };
    } catch {
      return undefined;
    }
  }
  return undefined;
}

/** Writes a JSON answer the way the server does. */
function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (body === undefined) return res.end();
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

/** Writes the contract's error shape. */
const sendError = (res, status, errorCode, message) =>
  sendJson(res, status, { success: false, errorCode, httpStatusCode: status, message });

/** Writes a sample file as a download. */
function sendFile(res, file) {
  res.statusCode = 200;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', file.mediaType);
  res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
  res.end(file.text);
}

/** The server's answer for an activity that does not exist or may not be seen (D-066). */
const UNAVAILABLE = [404, 'hvl:activity-unavailable', 'error.activityUnavailable'];

/** The activity a route's `:contentId` names; a refusal (404) when it names none. */
function activityFor(route, params) {
  if (params.contentId === undefined) return {};
  const kind = ROUTE_KINDS[route.operationId];
  const known =
    activityById(params.contentId) ??
    (kind === 'refuse' ? ARCHIVED.find((each) => each.id === params.contentId) : undefined);
  if (!known) return { refusal: UNAVAILABLE };
  return { activity: known };
}

/** The first success status a route declares. */
const okStatusOf = (route) =>
  Object.keys(route.responses)
    .map(Number)
    .find((status) => status < 300) ?? 200;

/**
 * Builds the `/api` handler.
 * @param {{ content: object | undefined, problems: string[] }} studio - The studio content (./studioAnswers.mjs).
 * @returns {(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => Promise<void>}
 *   Answers a request whose path starts with `/api/`.
 */
export function createApiAnswers(studio) {
  return async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://preview.invalid');
    const who = whoOf(req);
    const locale = who?.locale ?? choiceOf(req.headers.cookie)?.locale ?? 'nn';
    const refuse = ([status, code, key]) => sendError(res, status, code, t(key, {}, locale));
    // WHY: the server's router ignores one trailing slash (Express's default), so the preview does too.
    const path =
      url.pathname.length > 5 && url.pathname.endsWith('/') ? url.pathname.slice(0, -1) : url.pathname;
    const found = routeOf(req.method ?? 'GET', path.slice('/api'.length));
    if (!found) return refuse([404, 'error.notFound', 'error.notFound']);
    const { route } = found;
    const params = route.params
      ? route.params.safeParse(found.params)
      : { success: true, data: found.params };
    if (!params.success) return refuse([404, 'error.notFound', 'error.notFound']);
    const query = route.query
      ? route.query.safeParse(Object.fromEntries(url.searchParams))
      : { success: true, data: {} };
    const kind = ROUTE_KINDS[route.operationId];
    if (kind === 'absent') return refuse([404, 'error.notFound', 'error.notFound']);
    const denied = accessRefusal(route, who, req, path);
    if (denied) return refuse(denied);
    if (!query.success) return refuse([400, 'error.badRequest', 'error.badRequest']);
    const { activity, refusal } = activityFor(route, params.data);
    if (refusal) return refuse(refusal);
    if (kind === 'refuse') return sendError(res, 409, PREVIEW_READ_ONLY_CODE, textsOf(locale).readOnly);
    const ctx = { who, locale, params: params.data, query: query.data, activity };
    if (kind === 'file') {
      const file = SAMPLE_FILES[route.operationId](ctx);
      return file.refused
        ? sendError(res, 409, PREVIEW_READ_ONLY_CODE, textsOf(locale).pdf)
        : sendFile(res, file);
    }
    if (route.operationId in STUDIO_ANSWERS) {
      if (!studio.content) return sendError(res, 503, 'error.generic', textsOf(locale).studioBroken);
      const body = await STUDIO_ANSWERS[route.operationId](studio, ctx);
      return body
        ? sendJson(res, okStatusOf(route), body)
        : refuse([404, 'error.notFound', 'error.notFound']);
    }
    const body = SAMPLE_ANSWERS[route.operationId](ctx);
    return body
      ? sendJson(res, okStatusOf(route), body)
      : refuse(activity ? UNAVAILABLE : [404, 'error.notFound', 'error.notFound']);
  };
}
