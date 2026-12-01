/**
 * Tests that a portal request refused for its CSRF token is sent once more with the session's current token, and
 * only for the person the page was opened by (D-131, D-177): the fresh token is fetched once and remembered, a token
 * that is no newer ends the attempt, someone else's session gets no retry and the page is told, and a Canvas page or
 * a page that never read its session never asks.
 *
 * Spec: AUTH-003, LTI-003
 */
// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { apiRequest, CSRF_HEADER, type ApiAuth } from '../../src/api/apiRequest';
import { resetCsrfRetryForTests, SESSION_CHANGED_EVENT } from '../../src/api/csrfRetry';
import { fetchPortalSession } from '../../src/api/portalSession';
import { errorBody, fakeFetch } from '../support/fakeFetch';

const SAVE = 'PUT /api/me/notices/formative-use';
const SESSION = 'GET /auth/session';
const stale = errorBody(401, 'hvl:csrf-invalid', 'Økta di kunne ikkje stadfestast.');
/** The session behind the browser's cookie: its token and whose it is, or nobody's. */
let session: { token: string; account: string } | undefined;
/** Answers the save only when it carries `accepted`, and the session as `session` is at the time. */
const server = (accepted: string) =>
  fakeFetch({
    [SAVE]: (request) =>
      request.headers[CSRF_HEADER] === accepted ? { status: 204 } : { status: 401, body: stale },
    [SESSION]: () =>
      session
        ? {
            status: 200,
            body: { roles: ['author'], locale: 'nn', csrfToken: session.token, account: session.account },
          }
        : { status: 401, body: errorBody(401, 'hvl:unauthenticated', 'Logg inn.') },
  });
/** Opens a page as the web app does: it reads the session, and so learns its token and its person. */
const openPage = async (): Promise<ApiAuth> => {
  const result = await fetchPortalSession();
  if (result.status !== 'signedIn') throw new Error('the page found no session');
  return { kind: 'portal', csrfToken: result.session.csrfToken };
};
const save = (auth: ApiAuth) =>
  apiRequest('/api/me/notices/formative-use', auth, { method: 'PUT', body: { version: 1 } });
const routes = (requests: { method: string; path: string }[]) =>
  requests.map((request) => `${request.method} ${request.path}`);

describe('[AUTH-003] a request refused for an out-of-date CSRF token', () => {
  let changes: number;
  const count = () => (changes += 1);
  beforeEach(() => {
    resetCsrfRetryForTests();
    changes = 0;
    window.removeEventListener(SESSION_CHANGED_EVENT, count);
    window.addEventListener(SESSION_CHANGED_EVENT, count);
  });

  it('[AUTH-003] is sent once more for the same person, with the session’s token, which later requests carry', async () => {
    // Arrange: the person signed in again in another tab
    session = { token: 'old-token', account: 'account-a' };
    const requests = server('new-token');
    const auth = await openPage();
    session = { token: 'new-token', account: 'account-a' };
    // Act
    const first = await save(auth);
    const later = await save(auth);
    // Assert
    expect([first.ok, later.ok, changes]).toEqual([true, true, 0]);
    expect(routes(requests)).toEqual([SESSION, SAVE, SESSION, SAVE, SAVE]);
    expect(requests.map((request) => request.headers[CSRF_HEADER])).toEqual([
      undefined,
      'old-token',
      undefined,
      'new-token',
      'new-token',
    ]);
  });

  it('[AUTH-003] is not sent again when someone else is now signed in, and the page is told', async () => {
    // Arrange: another person signed in in the same browser
    session = { token: 'old-token', account: 'account-a' };
    const requests = server('new-token');
    const auth = await openPage();
    session = { token: 'new-token', account: 'account-b' };
    // Act
    const result = await save(auth);
    const again = await save(auth);
    // Assert
    expect(result).toMatchObject({ ok: false, status: 401, error: { errorCode: 'hvl:csrf-invalid' } });
    expect(again.ok).toBe(false);
    expect(routes(requests)).toEqual([SESSION, SAVE, SESSION, SAVE, SESSION]);
    expect(requests.filter((request) => request.headers[CSRF_HEADER] === 'new-token')).toEqual([]);
    expect(changes).toBe(2);
  });

  it.each([
    ['the session still has the refused token', { token: 'old-token', account: 'account-a' }],
    ['nobody is signed in any more', undefined],
  ])('[AUTH-003] is shown as refused when %s, after one question', async (_case, now) => {
    // Arrange
    session = { token: 'old-token', account: 'account-a' };
    const requests = server('another-token');
    const auth = await openPage();
    session = now;
    // Act
    const result = await save(auth);
    // Assert
    expect(result).toMatchObject({ ok: false, status: 401, error: { errorCode: 'hvl:csrf-invalid' } });
    expect(routes(requests)).toEqual([SESSION, SAVE, SESSION]);
    expect(changes).toBe(0);
  });

  it('[AUTH-003] a second refusal after the retry is shown, with no third attempt', async () => {
    // Arrange: the session hands out a token the save still refuses
    session = { token: 'old-token', account: 'account-a' };
    const requests = server('never-accepted');
    const auth = await openPage();
    session = { token: 'new-token', account: 'account-a' };
    // Act
    const result = await save(auth);
    // Assert
    expect(result).toMatchObject({ ok: false, status: 401 });
    expect(routes(requests)).toEqual([SESSION, SAVE, SESSION, SAVE]);
  });

  it('[AUTH-003] a page that never read its session, and so knows no person, never asks', async () => {
    // Arrange
    session = { token: 'new-token', account: 'account-a' };
    const requests = server('new-token');
    // Act
    const result = await save({ kind: 'portal', csrfToken: 'old-token' });
    // Assert
    expect(result).toMatchObject({ ok: false, status: 401 });
    expect(routes(requests)).toEqual([SAVE]);
  });

  it('[LTI-003] a Canvas page, which has no session, never asks for one', async () => {
    // Arrange
    session = { token: 'new-token', account: 'account-a' };
    const requests = server('new-token');
    // Act
    const result = await save({ kind: 'lti', ltik: 'ltik-1' });
    // Assert
    expect(result).toMatchObject({ ok: false, status: 401 });
    expect(requests).toHaveLength(1);
  });
});
