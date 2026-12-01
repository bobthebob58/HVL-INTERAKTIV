/**
 * csrfRetry — when the server says the CSRF token a page holds is out of date, asks once for the session's current
 * one, so the request can be sent again, but only while the session is still the person's the page was opened by.
 *
 * Why: a page keeps the token it read when it opened. The session behind it can be replaced while the page is
 *      open (the same person signs in again in another tab), and every save from the open page then answered
 *      `hvl:csrf-invalid` until a reload. The cookie still names a session of this browser, so the page may ask
 *      for that session's token and try once more (AUTH-003, D-131). The cookie may also name someone else's session,
 *      when another person signed in in the same browser; the page must then repeat nothing (D-177).
 * Spec: AUTH-003
 * Invariants:
 *   - Asks `GET /auth/session` at most once per refused request; a token that is no newer ends the attempt.
 *   - SECURITY: repeats a request only when the session's `account` is the one the page read with its token
 *     (`rememberSessionAccount`); otherwise it repeats nothing and raises `SESSION_CHANGED_EVENT` when someone else's
 *     session answered. A page that knows no account never asks.
 *   - A fresher token is remembered against the one the page holds, so later requests carry it straight away.
 *   - The token and the account live in this module's memory only; nothing is written to storage, a cookie or a log.
 *   - Never throws.
 * Collaborators: ./apiRequest.ts (the only caller), ./portalSession.ts (remembers the account), ../components/
 *   SessionChangedAlert.tsx (listens), apps/server/src/auth/feide/feideLoginRoutes.ts (`/auth/session`).
 * Tests: apps/web/test/api/csrfRetry.test.ts, apps/web/test/components/SessionChangedAlert.test.tsx
 */

/** The code the server refuses a request with when its CSRF token is not the session's. */
const CSRF_INVALID = 'hvl:csrf-invalid';

/** The event a page raises when someone else's session answered behind its cookie (../components/SessionChangedAlert). */
export const SESSION_CHANGED_EVENT = 'hvl:session-changed';

/** The session's newer token, by the token a page still holds. */
const fresher = new Map<string, string>();
/** The person a page was opened by (the session's `account`), by the token the page read with it. */
const openedBy = new Map<string, string>();

/**
 * Remembers whose session a page opened with, so that a refused request is repeated only for that person.
 * @param token - The CSRF token the page read.
 * @param account - The session answer's `account`; anything but a non-empty string is not remembered.
 */
export function rememberSessionAccount(token: string, account: unknown): void {
  if (typeof account === 'string' && account !== '') openedBy.set(token, account);
}

/**
 * The token to send for the one a page holds.
 * @param held - The token the page read when it opened.
 * @returns The newer token when one was fetched since, else `held`.
 */
export const currentCsrfToken = (held: string): string => fresher.get(held) ?? held;

/**
 * Tells whether an answer refuses the request for its CSRF token.
 * @param response - The answer; its body stays readable.
 * @returns True for a 401 whose error code is `hvl:csrf-invalid`.
 */
export async function isCsrfRefusal(response: Response): Promise<boolean> {
  if (response.status !== 401) return false;
  try {
    const body: unknown = await response.clone().json();
    return (body as { errorCode?: unknown } | null)?.errorCode === CSRF_INVALID;
  } catch {
    return false;
  }
}

/**
 * Asks for the session's current token.
 * @param held - The token the page holds, which the server refused.
 * @returns The newer token, or undefined when there is no session, its token is the refused one, or it is someone
 *   else's session (which raises `SESSION_CHANGED_EVENT`).
 */
export async function fresherCsrfToken(held: string): Promise<string | undefined> {
  const person = openedBy.get(held);
  // SECURITY: a page that does not know whose it is repeats nothing (D-177).
  if (person === undefined) return undefined;
  try {
    const response = await fetch('/auth/session', {
      headers: { Accept: 'application/json' },
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (!response.ok) return undefined;
    const body = (await response.json()) as { csrfToken?: unknown; account?: unknown } | null;
    const token = body?.csrfToken;
    if (typeof token !== 'string' || token === '' || token === currentCsrfToken(held)) return undefined;
    // SECURITY: someone else signed in behind this page's cookie; the page repeats nothing and says so (D-177).
    if (body?.account !== person) {
      if (typeof window !== 'undefined') window.dispatchEvent(new Event(SESSION_CHANGED_EVENT));
      return undefined;
    }
    fresher.set(held, token);
    return token;
  } catch {
    return undefined;
  }
}

/** Forgets every remembered token and account; for tests only, which share this module between cases. */
export function resetCsrfRetryForTests(): void {
  fresher.clear();
  openedBy.clear();
}
