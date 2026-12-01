/**
 * csrfRetry — when the server says the CSRF token a page holds is out of date, asks once for the session's current
 * one, so the request can be sent again, but only when the server says the session is still the person's the page
 * was opened by.
 *
 * Why: a page keeps the token it read when it opened. The session behind it can be replaced while the page is
 *      open (the same person signs in again in another tab), and every save from the open page then answered
 *      `hvl:csrf-invalid` until a reload. The cookie still names a session of this browser, so the page may ask
 *      for that session's token and try once more (AUTH-003, D-131). The cookie may also name someone else's session,
 *      when another person signed in in the same browser; the page must then repeat nothing (D-177).
 * Spec: AUTH-003
 * Invariants:
 *   - Asks `GET /auth/session` at most once per refused request, with the same-person proof the page was given
 *     (`rememberPersonProof`); a token that is no newer than the one the refused request carried ends the attempt.
 *   - SECURITY: repeats a request only when the answer says `samePerson: true` (raising `SESSION_SAME_EVENT`); on
 *     `false` it repeats nothing and raises `SESSION_CHANGED_EVENT`; an answer without it, and a page that holds no
 *     proof, repeat nothing.
 *   - A fresher token is remembered against the one the page holds, so later requests carry it straight away.
 *   - PRIVACY: the token and the proof live in this module's memory only; nothing is written to storage, a cookie or
 *     a log. The proof names no one: the server makes a new one for every answer (D-177).
 *   - Never throws.
 * Collaborators: ./apiRequest.ts (the only caller), ./portalSession.ts (remembers the proof),
 *   ../components/SessionChangedAlert.tsx (listens), apps/server/src/auth/feide/feideLoginRoutes.ts (`/auth/session`).
 * Tests: apps/web/test/api/csrfRetry.test.ts, apps/web/test/components/SessionChangedAlert.test.tsx
 */

/** The code the server refuses a request with when its CSRF token is not the session's. */
const CSRF_INVALID = 'hvl:csrf-invalid';

/** The header that carries a page's same-person proof; the same name as api-contract's `PERSON_PROOF_HEADER_NAME`. */
export const PERSON_PROOF_HEADER = 'x-hvli-person-proof';

/** The event a page raises when someone else's session answered behind its cookie (../components/SessionChangedAlert). */
export const SESSION_CHANGED_EVENT = 'hvl:session-changed';

/** The event a page raises when its own person's session answers again, so an earlier alert no longer holds. */
export const SESSION_SAME_EVENT = 'hvl:session-same';

/** The session's newer token, by the token a page still holds. */
const fresher = new Map<string, string>();
/** The same-person proof a page was given with its token, by that token. */
const proofOf = new Map<string, string>();

/**
 * Keeps the proof of whose session a page opened with, so that a refused request is repeated only for that person.
 * @param token - The CSRF token the page read.
 * @param proof - The session answer's `personProof`; anything but a non-empty string is not kept.
 */
export function rememberPersonProof(token: string, proof: unknown): void {
  if (typeof proof === 'string' && proof !== '') proofOf.set(token, proof);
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
 * Asks for the session's current token, and whether the session is still the person's the page was opened by.
 * @param held - The token the page read when it opened.
 * @param sent - The token the refused request carried.
 * @returns The newer token for the same person (raising `SESSION_SAME_EVENT`); undefined when there is no session, its
 *   token is the refused one, the page holds no proof, or the answer does not say it is the same person (raising
 *   `SESSION_CHANGED_EVENT` when it says it is someone else).
 */
export async function fresherCsrfToken(held: string, sent: string): Promise<string | undefined> {
  const proof = proofOf.get(held);
  // SECURITY: a page that cannot show whose it is repeats nothing (D-177).
  if (proof === undefined) return undefined;
  try {
    const response = await fetch('/auth/session', {
      headers: { Accept: 'application/json', [PERSON_PROOF_HEADER]: proof },
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (!response.ok) return undefined;
    const body = (await response.json()) as { csrfToken?: unknown; samePerson?: unknown } | null;
    const token = body?.csrfToken;
    if (typeof token !== 'string' || token === '' || token === sent) return undefined;
    const same = body?.samePerson;
    // SECURITY: someone else signed in behind this page's cookie; the page repeats nothing and says so (D-177).
    if (same === false) tell(SESSION_CHANGED_EVENT);
    if (same !== true) return undefined;
    fresher.set(held, token);
    tell(SESSION_SAME_EVENT);
    return token;
  } catch {
    return undefined;
  }
}

/** Raises one of this module's events on the page, where there is one. */
function tell(event: string): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(event));
}

/** Forgets every remembered token and proof; for tests only, which share this module between cases. */
export function resetCsrfRetryForTests(): void {
  fresher.clear();
  proofOf.clear();
}
