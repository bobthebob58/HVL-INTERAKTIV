/**
 * Tests that the sample data tells one story and follows the server's rules (D-184): each activity has one owner on
 * every page, Innsikt hides a group of 1 to 4 and shows 0 as the server does, no period reads as shortened, the CSV
 * file is the server's own, and every persona's answers pass the contract's schemas, for every activity.
 *
 * Why: the second read of step 66a found owners that changed from page to page, a hidden 0, a false «shortened
 *      period» note and a CSV unlike the server's; a reviewer would take those for the system's behaviour.
 * Spec: NFR-008
 * Tests: this file.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { API_ROUTES } from '../../../packages/api-contract/src/index.ts';
import { insightCsvFilename, insightCsvText } from '../../../apps/server/src/insight/http/insightCsvText.ts';
import { isShortenedPeriod } from '../../../apps/web/src/features/insight/insightPeriods.ts';
import { CANVAS_LTIKS } from '../personas.mjs';
import { ACTIVITIES } from '../samples/activities.mjs';
import { insightOf } from '../samples/insight.mjs';
import { choiceCookie, send, startRecordingPreview } from './previewHarness.mjs';

let preview;
beforeAll(async () => {
  preview = await startRecordingPreview();
});
afterAll(() => preview.close());

const json = async (path, cookie, headers = {}) =>
  (await send(preview.url, path, { cookie, headers })).json();
const author = choiceCookie('author');
const routeOf = (operationId) => API_ROUTES.find((route) => route.operationId === operationId);

/** Every count cell of a view, with its path, for the suppression rule. */
const countCells = (value, path = '') =>
  value && typeof value === 'object'
    ? Object.entries(value).flatMap(([key, child]) =>
        child &&
        typeof child === 'object' &&
        'suppressed' in child &&
        ['learners', 'started', 'completed', 'courseLearners', 'noAnswer'].includes(key)
          ? [[`${path}.${key}`, child]]
          : countCells(child, `${path}.${key}`),
      )
    : [];

describe('[NFR-008] the sample data', () => {
  it('[NFR-008] an activity has the same owner in the bank, the admin list and the sharing tab', async () => {
    // Act
    const bank = await json('/api/bank', author);
    const admin = await json('/api/admin/content', choiceCookie('admin'));
    // Assert
    for (const item of bank.items) {
      const listed = admin.items.find((each) => each.id === item.contentId);
      const sharing = await json(`/api/content/${item.contentId}/coauthors`, author);
      expect([listed.ownerName, sharing.owner.displayName], item.title).toEqual([
        item.ownerName,
        item.ownerName,
      ]);
    }
  });

  it.each(['7d', '14d', '30d', 'semester'])(
    '[NFR-008] a %s view is not shown as shortened, and hides only 1 to 4',
    (period) => {
      // Act
      const view = insightOf(ACTIVITIES[0].id, { period, context: 'portal' });
      // Assert
      expect(isShortenedPeriod(view.scope)).toBe(false);
      const shown = countCells(view).filter(([, cell]) => !cell.suppressed);
      expect(shown.filter(([, cell]) => cell.value > 0 && cell.value < view.scope.k)).toEqual([]);
      expect(shown.some(([, cell]) => cell.value === 0)).toBe(true);
    },
  );

  it.each(['nn', 'nb', 'en'])(
    '[NFR-008] the Innsikt CSV in %s is the server’s own file of the sample view',
    async (locale) => {
      // Act
      const answer = await send(
        preview.url,
        `/api/content/${ACTIVITIES[0].id}/insight/export?period=7d&context=portal`,
        {
          cookie: choiceCookie('author', locale),
        },
      );
      // Assert
      const view = insightOf(ACTIVITIES[0].id, { period: '7d', context: 'portal' });
      // WHY: `text()` drops a leading byte-order mark, which the server's file has; the bytes keep it.
      expect(Buffer.from(await answer.arrayBuffer()).toString('utf8')).toBe(insightCsvText(view, locale));
      expect(answer.headers.get('content-disposition')).toBe(
        `attachment; filename="${insightCsvFilename(view.scope, locale)}"`,
      );
    },
  );

  it.each(ACTIVITIES.map((activity) => [activity.title, activity]))(
    '[NFR-008] %s: the author’s answers pass their schemas',
    async (_title, activity) => {
      // Act
      const routes = API_ROUTES.filter(
        (route) => route.method === 'get' && route.path.includes(':contentId') && !route.mediaType,
      );
      const results = await Promise.all(
        routes
          .filter((route) => route.responses[200]?.schema)
          .map(async (route) => {
            const path = `/api${route.path.replace(':contentId', activity.id)}`;
            const query = route.operationId === 'getInsight' ? '?period=7d&context=portal' : '';
            const answer = await send(preview.url, path + query, { cookie: author });
            return [
              route.operationId,
              answer.status,
              route.responses[200].schema.safeParse(await answer.json()).success,
            ];
          }),
      );
      // Assert
      expect(results.filter(([, status, ok]) => status !== 200 || !ok)).toEqual([]);
    },
  );

  it('[NFR-008] Canvas and the student in the portal get answers that pass their schemas', async () => {
    // Act
    const teacher = { authorization: `Bearer ${CANVAS_LTIKS.teacher}` };
    const me = await json('/api/me', undefined, teacher);
    const contexts = await json(`/api/content/${ACTIVITIES[0].id}/insight/contexts`, undefined, teacher);
    const learnerView = await json(`/api/content/${ACTIVITIES[0].id}`, choiceCookie('learner'));
    // Assert
    expect(routeOf('getMe').responses[200].schema.safeParse(me).success).toBe(true);
    expect(routeOf('getInsightContexts').responses[200].schema.safeParse(contexts).success).toBe(true);
    expect(routeOf('getContent').responses[200].schema.safeParse(learnerView).success).toBe(true);
    expect([me.kind, learnerView.mayEdit]).toEqual(['lti', false]);
  });
});
