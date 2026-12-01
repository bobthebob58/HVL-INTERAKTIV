/**
 * samePersonProof — the proof a page keeps of whose session it was opened in, which only the server can check later
 * against the session behind the cookie (D-177).
 *
 * Why: a page repeats a request refused for its CSRF token with the session's current token (D-131) only when the
 *      session is still the same person's. The page knows no user ID (DATA-002), and it gets no value that names a
 *      person across pages either: every answer's proof is new, and only the server can tell whether two belong to
 *      one person.
 * Spec: AUTH-003, DATA-002
 * Invariants:
 *   - A proof is `<nonce>.<mac>`: 16 random bytes, and HMAC-SHA256 of `<nonce>|<user ID>` under the `session-person`
 *     purpose key of the identity ring's current key (D-055), both base64url (22 and 43 characters).
 *   - It is checked under every key of the ring, so a key rotation leaves a person the same person; a proof that is
 *     malformed, made for another user or under a removed key is nobody's. The comparison takes constant time.
 *   - PRIVACY: a proof is no ID: two proofs of one person share nothing a script could compare. Stored and logged
 *     nowhere.
 * Collaborators: ../../security/keys/IdentityHasher.ts, ../feide/feideLoginRoutes.ts (`GET /auth/session`),
 *   packages/api-contract (`PERSON_PROOF_HEADER_NAME`).
 * Tests: apps/server/test/auth/session/samePersonProof.test.ts, apps/server/test/auth/feide/samePersonProof.int.test.ts
 */
import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { IdentityHasher } from '../../security/keys/IdentityHasher.js';

const PROOF = /^([\w-]{22})\.([\w-]{43})$/;
const source = (nonce: string, userId: string): string => `${nonce}|${userId}`;

/**
 * A new proof that the session is this person's.
 * @param hasher - The identity hasher (`IDENTITY_HASH_KEYS`).
 * @param userId - The internal user ID of the session.
 * @returns `<nonce>.<mac>`, 66 characters, different in every call.
 */
export function personProof(hasher: Pick<IdentityHasher, 'hash'>, userId: string): string {
  const nonce = randomBytes(16).toString('base64url');
  return `${nonce}.${hasher.hash('session-person', source(nonce, userId)).hash}`;
}

/**
 * Whether a proof a page kept was made for the person of the session now.
 * @param hasher - The identity hasher (`IDENTITY_HASH_KEYS`).
 * @param userId - The internal user ID of the session now.
 * @param proof - What the page sent; anything but a proof of this user under a key of the ring is false.
 * @returns True for the same person.
 */
export function isSamePerson(
  hasher: Pick<IdentityHasher, 'candidates'>,
  userId: string,
  proof: string,
): boolean {
  const [, nonce, mac] = PROOF.exec(proof) ?? [];
  if (nonce === undefined || mac === undefined) return false;
  const given = Buffer.from(mac, 'utf8');
  return hasher.candidates('session-person', source(nonce, userId)).some(({ hash }) => {
    const expected = Buffer.from(hash, 'utf8');
    return expected.length === given.length && timingSafeEqual(expected, given);
  });
}
