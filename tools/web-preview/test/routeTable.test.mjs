/**
 * Tests the preview's table of API routes against the contract (D-184): every route of `API_ROUTES` is classified,
 * and nothing else is; each sample answer passes the route's own response schema; each sample file has the route's
 * media type; each refusal is the contract's error shape with the preview's own code; and a route the preview does
 * not serve answers 404.
 *
 * Spec: NFR-008
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { API_ROUTES, errorBodySchema } from '../../../packages/api-contract/src/index.ts';
import { ROUTE_KINDS, PREVIEW_READ_ONLY_CODE } from '../routeTable.mjs';
import { ACTIVITIES } from '../samples/activities.mjs';
import { PEOPLE } from '../samples/people.mjs';
import { choiceCookie, send, startRecordingPreview } from './previewHarness.mjs';

/** Query values for the routes whose query is required, or worth sending. */
const QUERIES = {
  getCourseOutcomes: { courseCode: 'PED1001' },
  getPlanner: { courseCode: 'PED1001' },
  searchPeople: { q: 'ing' },
  searchPeopleAsAdmin: { q: 'ing' },
  exportMappe: { format: 'md' },
  getInsight: { period: '7d', context: 'portal' },
  exportInsightCsv: { period: '7d', context: 'portal' },
};

let preview;
let patternId;

/** The path of a route with sample values in place of its parameters. */
const pathOf = (route) =>
  `/api${route.path}`
    .replace(':contentId', ACTIVITIES[0].id)
    .replace(':userId', PEOPLE[0].userId)
    .replace(':patternId', patternId)
    .replace(':locale', 'nn')
    .replace(':noticeId', 'formative-use') +
  (QUERIES[route.operationId] ? `?${new URLSearchParams(QUERIES[route.operationId])}` : '');

/** Who asks: the admin for admin routes, the teacher for the rest. */
const cookieOf = (route) =>
  route.auth === 'none' ? undefined : choiceCookie(route.auth === 'admin' ? 'admin' : 'author');

beforeAll(async () => {
  preview = await startRecordingPreview();
  const overview = await (await send(preview.url, '/api/studio')).json();
  patternId = overview.patterns[0].id;
});
afterAll(() => preview.close());

describe('[NFR-008] the preview answers every route of the API list', () => {
  it('[NFR-008] classifies exactly the routes of API_ROUTES, each as one of five kinds', () => {
    // Assert
    expect(Object.keys(ROUTE_KINDS).sort()).toEqual(API_ROUTES.map((route) => route.operationId).sort());
    expect(new Set(Object.values(ROUTE_KINDS))).toEqual(
      new Set(['sample', 'file', 'readOnly', 'refuse', 'absent']),
    );
  });

  it('[NFR-008] sends the query values the routes require', () => {
    // Assert
    for (const route of API_ROUTES.filter((each) => each.query)) {
      expect(route.query.safeParse(QUERIES[route.operationId] ?? {}).success, route.operationId).toBe(true);
    }
  });

  it.each(API_ROUTES.filter((route) => ['sample', 'readOnly'].includes(ROUTE_KINDS[route.operationId])))(
    '[NFR-008] $operationId: the sample answer passes the route’s response schema',
    async (route) => {
      // Act
      const answer = await send(preview.url, pathOf(route), {
        method: route.method.toUpperCase(),
        cookie: cookieOf(route),
      });
      const body = answer.status === 204 ? undefined : await answer.json();
      // Assert
      const ok = Object.keys(route.responses)
        .map(Number)
        .find((status) => status < 300);
      expect(answer.status).toBe(ok);
      const schema = route.responses[ok].schema;
      if (schema) expect(schema.safeParse(body).error?.issues ?? []).toEqual([]);
    },
  );

  it.each(API_ROUTES.filter((route) => ROUTE_KINDS[route.operationId] === 'file'))(
    '[NFR-008] $operationId: the sample file has the route’s media type',
    async (route) => {
      // Act
      const answer = await send(preview.url, pathOf(route), {
        method: route.method.toUpperCase(),
        cookie: cookieOf(route),
      });
      // Assert
      const media = [route.responses[200].mediaType].flat();
      expect(answer.status).toBe(200);
      expect(media).toContain(answer.headers.get('content-type'));
      expect((await answer.text()).length).toBeGreaterThan(0);
    },
  );

  it.each(API_ROUTES.filter((route) => ROUTE_KINDS[route.operationId] === 'refuse'))(
    '[NFR-008] $operationId: refused in the contract’s error shape, with the preview’s own code',
    async (route) => {
      // Act
      const answer = await send(preview.url, pathOf(route), {
        method: route.method.toUpperCase(),
        cookie: cookieOf(route),
      });
      const body = await answer.json();
      // Assert
      expect(answer.status).toBe(409);
      expect(errorBodySchema.safeParse(body).success).toBe(true);
      expect(body.errorCode).toBe(PREVIEW_READ_ONLY_CODE);
    },
  );

  it.each(API_ROUTES.filter((route) => ROUTE_KINDS[route.operationId] === 'absent'))(
    '[NFR-008] $operationId: not served in the preview (404)',
    async (route) => {
      // Act
      const answer = await send(preview.url, pathOf(route), { method: route.method.toUpperCase() });
      // Assert
      expect(answer.status).toBe(404);
    },
  );
});
