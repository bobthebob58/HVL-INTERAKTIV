/**
 * sessionAccount — the `account` of the session answer: a keyed hash that is the same for every session of one
 * person, so a page can tell whether the session behind its cookie is still its own person's (D-177).
 *
 * Why: a page repeats a request refused for its CSRF token with the session's current token (D-131) only when the
 *      session is still the same person's. The page knows no user ID (DATA-002), so the server gives it this value
 *      to compare instead.
 * Spec: AUTH-003, DATA-002
 * Invariants:
 *   - base64url(HMAC-SHA256(the `session-account` purpose key of the identity ring's current key, user ID)): 43
 *     characters. It is never the user ID, and its purpose key keeps it apart from every stored identity hash (D-055).
 *   - PRIVACY: computed for each answer, stored nowhere and logged nowhere; a key rotation changes it.
 * Collaborators: ../../security/keys/IdentityHasher.ts, ../feide/feideLoginRoutes.ts (`GET /auth/session`).
 * Tests: apps/server/test/auth/feide/sessionAccount.int.test.ts, apps/server/test/auth/feide/feideLogout.int.test.ts
 */
import type { IdentityHasher } from '../../security/keys/IdentityHasher.js';

/**
 * The session answer's `account` for a person.
 * @param hasher - The identity hasher (`IDENTITY_HASH_KEYS`).
 * @param userId - The internal user ID of the session.
 * @returns 43 base64url characters, the same for every session of the person while the ring's current key stays.
 */
export const sessionAccount = (hasher: Pick<IdentityHasher, 'hash'>, userId: string): string =>
  hasher.hash('session-account', userId).hash;
