/**
 * Tests that a portal request refused for its CSRF token is sent once more with the session's current token, and
 * only when the server says the session is still the person's the page was opened by (D-131, D-177): the page sends
 * the proof it was given, the fresh token is fetched once and remembered (and the page told it is its own person's
 * session), two requests refused together are both repeated, a token that is no newer ends the attempt, someone
 * else's session gets no retry and the page is told, an answer that says nothing about the person gets no retry, and
 * a Canvas page or one that never read its session never asks.
 *
 * Spec: AUTH-003, LTI-003
 */
// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { apiRequest, CSRF_HEADER, type ApiAuth } from '../../src/api/apiRequest';
import {
  PERSON_PROOF_HEADER,
  resetCsrfRetryForTests,
  SESSION_CHANGED_EVENT,
  SESSION_SAME_EVENT,
} from '../../src/api/csrfRetry';
import { fetchPortalSession } from '../../src/api/portalSession';
import { errorBody, fakeFetch, type RecordedRequest } from '../support/fakeFetch';

const SAVE = 'PUT /api/me/notices/formative-use';
const SESSION = 'GET /auth/session';
const stale = errorBody(401, 'hvl:csrf-invalid', 'Økta di kunne ikkje stadfestast.');
/** The session behind the browser's cookie: its token and whose it is; `silent` leaves `samePerson` out. */
let session: { token: string; person: string; silent?: boolean } | undefined;

/** The session answer: a proof of its person, and whether a proof the page sent is that person's. */
function sessionAnswer(request: RecordedRequest) {
  if (!session) return { status: 401, body: errorBody(401, 'hvl:unauthenticated', 'Logg inn.') };
  const kept = request.headers[PERSON_PROOF_HEADER];
  const same =
    kept === undefined || session.silent ? {} : { samePerson: kept === `proof-of-${session.person}` };
  const answer = { roles: ['author'], locale: 'nn', csrfToken: session.token };
  return { status: 200, body: { ...answer, personProof: `proof-of-${session.person}`, ...same } };
}
/** Answers the save only when it carries `accepted`, and the session as it is at the time. */
const server = (accepted: string) =>
  fakeFetch({
    [SAVE]: (request) =>
      request.headers[CSRF_HEADER] === accepted ? { status: 204 } : { status: 401, body: stale },
    [SESSION]: sessionAnswer,
  });
/** Opens a page as the web app does: it reads the session, and so learns its token and its proof. */
const openPage = async (): Promise<ApiAuth> => {
  const result = await fetchPortalSession();
  if (result.status !== 'signedIn') throw new Error('the page found no session');
  return { kind: 'portal', csrfToken: result.session.csrfToken };
};
const save = (auth: ApiAuth) =>
  apiRequest('/api/me/notices/formative-use', auth, { method: 'PUT', body: { version: 1 } });
const routes = (requests: readonly RecordedRequest[]) =>
  requests.map((request) => `${request.method} ${request.path}`);

describe('[AUTH-003] a request refused for an out-of-date CSRF token', () => {
  let changes: number;
  let sames: number;
  const count = () => (changes += 1);
  const countSame = () => (sames += 1);
  beforeEach(() => {
    resetCsrfRetryForTests();
    changes = 0;
    sames = 0;
    window.removeEventListener(SESSION_CHANGED_EVENT, count);
    window.addEventListener(SESSION_CHANGED_EVENT, count);
    window.removeEventListener(SESSION_SAME_EVENT, countSame);
    window.addEventListener(SESSION_SAME_EVENT, countSame);
  });

  it('[AUTH-003] is sent once more for the same person, with the session’s token, which later requests carry', async () => {
    // Arrange: the person signed in again in another tab
    session = { token: 'old-token', person: 'a' };
    const requests = server('new-token');
    const auth = await openPage();
    session = { token: 'new-token', person: 'a' };
    // Act
    const first = await save(auth);
    const later = await save(auth);
    // Assert
    expect([first.ok, later.ok, changes, sames]).toEqual([true, true, 0, 1]);
    expect(routes(requests)).toEqual([SESSION, SAVE, SESSION, SAVE, SAVE]);
    expect(requests[2]?.headers[PERSON_PROOF_HEADER]).toBe('proof-of-a');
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
    session = { token: 'old-token', person: 'a' };
    const requests = server('new-token');
    const auth = await openPage();
    session = { token: 'new-token', person: 'b' };
    // Act
    const result = await save(auth);
    const again = await save(auth);
    // Assert
    expect(result).toMatchObject({ ok: false, status: 401, error: { errorCode: 'hvl:csrf-invalid' } });
    expect(again.ok).toBe(false);
    expect(routes(requests)).toEqual([SESSION, SAVE, SESSION, SAVE, SESSION]);
    expect(requests.filter((request) => request.headers[CSRF_HEADER] === 'new-token')).toEqual([]);
    expect([changes, sames]).toEqual([2, 0]);
  });

  it('[AUTH-003] two requests refused together are both sent once more', async () => {
    // Arrange
    session = { token: 'old-token', person: 'a' };
    const requests = server('new-token');
    const auth = await openPage();
    session = { token: 'new-token', person: 'a' };
    // Act
    const results = await Promise.all([save(auth), save(auth)]);
    // Assert
    expect(results.map((result) => result.ok)).toEqual([true, true]);
    expect(requests.filter((request) => request.headers[CSRF_HEADER] === 'new-token')).toHaveLength(2);
  });

  it('[AUTH-003] is not sent again when the answer says nothing about the person, and the page is not told', async () => {
    // Arrange: an answer without `samePerson`, as from a server before D-177
    session = { token: 'old-token', person: 'a' };
    const requests = server('new-token');
    const auth = await openPage();
    session = { token: 'new-token', person: 'a', silent: true };
    // Act
    const result = await save(auth);
    // Assert
    expect(result.ok).toBe(false);
    expect(routes(requests)).toEqual([SESSION, SAVE, SESSION]);
    expect(changes).toBe(0);
  });

  it.each([
    ['the session still has the refused token', { token: 'old-token', person: 'a' }],
    ['nobody is signed in any more', undefined],
  ])('[AUTH-003] is shown as refused when %s, after one question', async (_case, now) => {
    // Arrange
    session = { token: 'old-token', person: 'a' };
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
    session = { token: 'old-token', person: 'a' };
    const requests = server('never-accepted');
    const auth = await openPage();
    session = { token: 'new-token', person: 'a' };
    // Act
    const result = await save(auth);
    // Assert
    expect(result).toMatchObject({ ok: false, status: 401 });
    expect(routes(requests)).toEqual([SESSION, SAVE, SESSION, SAVE]);
  });

  it('[AUTH-003] a page that never read its session, and so holds no proof, never asks', async () => {
    // Arrange
    session = { token: 'new-token', person: 'a' };
    const requests = server('new-token');
    // Act
    const result = await save({ kind: 'portal', csrfToken: 'old-token' });
    // Assert
    expect(result).toMatchObject({ ok: false, status: 401 });
    expect(routes(requests)).toEqual([SAVE]);
  });

  it('[LTI-003] a Canvas page, which has no session, never asks for one', async () => {
    // Arrange
    session = { token: 'new-token', person: 'a' };
    const requests = server('new-token');
    // Act
    const result = await save({ kind: 'lti', ltik: 'ltik-1' });
    // Assert
    expect(result).toMatchObject({ ok: false, status: 401 });
    expect(requests).toHaveLength(1);
  });
});
