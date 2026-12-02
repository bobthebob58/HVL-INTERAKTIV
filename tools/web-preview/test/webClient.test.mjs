/**
 * Tests the preview with the web app's own client code (apps/web/src/api), as the pages use it in a browser
 * (D-184): each persona's session reads as signed in or signed out; a sample list arrives as data; a save comes back
 * as an error whose message the pages show, in the chosen language; each route's sign-in rule holds (401 signed out,
 * 403 for a role the route is not for); and a Canvas page's requests, which carry the launch token and no cookie, act
 * for the Canvas persona the token names.
 *
 * Spec: NFR-008
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { apiRequest } from '../../../apps/web/src/api/apiRequest.ts';
import { fetchPortalSession } from '../../../apps/web/src/api/portalSession.ts';
import { CANVAS_LTIKS } from '../personas.mjs';
import { ACTIVITIES } from '../samples/activities.mjs';
import { choiceCookie, send, startRecordingPreview, withBrowserFetch } from './previewHarness.mjs';

let preview;
beforeAll(async () => {
  preview = await startRecordingPreview();
});
afterAll(() => preview.close());

const portal = { kind: 'portal', csrfToken: 'preview' };

describe('[NFR-008] the web app’s own client against the preview', () => {
  it.each([
    ['author', ['author']],
    ['admin', ['author', 'admin']],
    ['learner', ['learner']],
  ])('[NFR-008] the %s persona is signed in with its roles', async (persona, roles) => {
    // Act
    const result = await withBrowserFetch(preview.url, choiceCookie(persona, 'nb'), fetchPortalSession);
    // Assert
    expect(result.status).toBe('signedIn');
    expect(result.session.roles).toEqual(roles);
    expect(result.session.locale).toBe('nb');
  });

  it('[NFR-008] without a choice, or as «signed out», the session is signed out', async () => {
    // Act
    const none = await withBrowserFetch(preview.url, undefined, fetchPortalSession);
    const out = await withBrowserFetch(preview.url, choiceCookie('signedOut'), fetchPortalSession);
    // Assert
    expect([none.status, out.status]).toEqual(['signedOut', 'signedOut']);
  });

  it('[NFR-008] a teacher’s list of activities arrives as data', async () => {
    // Act
    const result = await withBrowserFetch(preview.url, choiceCookie('author'), () =>
      apiRequest('/api/content', portal),
    );
    // Assert
    expect(result.ok).toBe(true);
    expect(result.data.items.map((item) => item.id)).toContain(ACTIVITIES[0].id);
  });

  it.each([
    ['nn', 'Dette er ei førehandsvising: ingenting blir lagra.'],
    ['en', 'This is a preview: nothing is saved.'],
  ])('[NFR-008] a save comes back as an error the page shows, in %s', async (locale, message) => {
    // Act
    const result = await withBrowserFetch(preview.url, choiceCookie('author', locale), () =>
      apiRequest(`/api/content/${ACTIVITIES[0].id}/publish`, portal, { method: 'POST', body: {} }),
    );
    // Assert
    expect(result.ok).toBe(false);
    expect(result.error?.message).toBe(message);
  });

  it('[NFR-008] signed out, a route that needs sign-in answers 401', async () => {
    // Act
    const result = await withBrowserFetch(preview.url, undefined, () => apiRequest('/api/content', portal));
    // Assert
    expect(result.status).toBe(401);
  });

  it('[NFR-008] a student on a teacher’s route, and a teacher on the admin’s, answer 403', async () => {
    // Act
    const student = await withBrowserFetch(preview.url, choiceCookie('learner'), () =>
      apiRequest('/api/learning-design/planner?courseCode=PED1001', portal),
    );
    const teacher = await withBrowserFetch(preview.url, choiceCookie('author'), () =>
      apiRequest('/api/admin/content', portal),
    );
    // Assert
    expect([student.status, teacher.status]).toEqual([403, 403]);
  });

  it('[NFR-008] a Canvas page’s requests act for the persona its launch token names, with no cookie', async () => {
    // Act
    const teacher = await withBrowserFetch(preview.url, choiceCookie('learner'), () =>
      apiRequest('/api/me', { kind: 'lti', ltik: CANVAS_LTIKS.teacher }),
    );
    const student = await withBrowserFetch(preview.url, choiceCookie('author'), () =>
      apiRequest(`/api/content/${ACTIVITIES[0].id}/grade-sync`, { kind: 'lti', ltik: CANVAS_LTIKS.student }),
    );
    // Assert
    expect(teacher.ok && teacher.data.kind).toBe('lti');
    expect(student.status).toBe(403);
  });

  it('[NFR-008] a Canvas page reaches only what its launch may, as the server’s token scope says', async () => {
    // Act
    const list = await withBrowserFetch(preview.url, undefined, () =>
      apiRequest('/api/content', { kind: 'lti', ltik: CANVAS_LTIKS.teacher }),
    );
    const insight = await withBrowserFetch(preview.url, undefined, () =>
      apiRequest(`/api/content/${ACTIVITIES[0].id}/insight/contexts`, {
        kind: 'lti',
        ltik: CANVAS_LTIKS.teacher,
      }),
    );
    const other = await withBrowserFetch(preview.url, undefined, () =>
      apiRequest(`/api/content/${ACTIVITIES[1].id}/insight/contexts`, {
        kind: 'lti',
        ltik: CANVAS_LTIKS.teacher,
      }),
    );
    // Assert
    expect([list.status, insight.status, other.status]).toEqual([403, 200, 403]);
    expect(list.error?.errorCode).toBe('hvl:not-from-canvas');
  });

  it('[NFR-008] a request with a launch token acts for the token’s persona even when it carries a cookie', async () => {
    // Act
    const answer = await send(preview.url, '/api/me', {
      cookie: choiceCookie('admin'),
      headers: { authorization: `Bearer ${CANVAS_LTIKS.student}` },
    });
    const body = await answer.json();
    // Assert
    expect(body.kind).toBe('lti');
    expect(body.roles).toEqual(['learner']);
  });

  it('[NFR-008] a Canvas route asked with an unknown launch token answers 401', async () => {
    // Act
    const result = await withBrowserFetch(preview.url, undefined, () =>
      apiRequest('/api/me', { kind: 'lti', ltik: 'not-a-preview-token' }),
    );
    // Assert
    expect(result.status).toBe(401);
  });
});
