/**
 * buildHistoryRotations — the key-rotation procedures the build-history tests use as their sample of a described
 * procedure whose numbered steps are not build steps.
 *
 * Why: the three key rings of the server's settings each describe their rotation as steps «(1)», «(2)», «(3)» and
 *      then name «the last step-2 restart»; the check must let those steps pass. The text is a copy, so a later
 *      rewording of the settings file does not change what the tests prove.
 * Spec: DOC-016
 * Invariants:
 *   - Each entry is one variable's comment block, copied line for line from apps/server/.env.example (the blocks of
 *     IDENTITY_HASH_KEYS, DATA_ENCRYPTION_KEYS and URL_SIGNING_KEYS), with its «#» markers.
 * Collaborators: ./buildHistoryProcedures.test.mjs (the only user).
 * Tests: used by tools/doc-lint/test/buildHistoryProcedures.test.mjs.
 */

/** The three rotation comment blocks, each a string of «#» lines joined by newlines. */
export const ROTATIONS = [
  [
    '# Purpose: key ring for stable identity hashes (Identity.subjectHash, AuthAuditEvent.ipHash), as id=base64,…',
    '#   with the current key first (D-055). Each key is at least 32 random bytes: `openssl rand -base64 32`; an',
    '#   ID is 1-32 characters of A-Z a-z 0-9 _ -. Rotate in three steps, also when a key leaked: (1) add the new key',
    '#   SECOND and restart every server (all can now find rows under both keys); (2) when every server runs that',
    '#   ring, move the new key first and restart every server (logins re-hash to it); (3) remove the old key at least',
    '#   13 months after the last step-2 restart. A server whose ring lacks a key cannot find rows made with it and',
    '#   would give that person a second account.',
    '# Secret: yes. Default: none, required. The example key is readable text, so production refuses it.',
  ],
  [
    "# Purpose: key ring that encrypts secrets at rest (LTI tool private keys, LTI access tokens, the session's Feide",
    "#   ID token, the grade jobs' LTI sub) with AES-256-GCM, as id=base64,… with the current key first (D-056). Rotate:",
    '#   (1) add the new key SECOND and restart every server (all can now read both keys); (2) when every server runs',
    '#   that ring, move the new key first and restart every server (start-up re-encrypts the LTI tool private keys);',
    "#   (3) remove the old key at least 31 days after the last step-2 restart: grade jobs keep the learner's LTI sub",
    '#   under it until 30 days after they stop (D-056 amendment, D-104). A key that has been first must stay in every',
    '#   ring until nothing uses it, so step 2 cannot be undone by removing the new key.',
    '# Secret: yes. Default: none, required. The example key is readable text, so production refuses it.',
  ],
  [
    "# Purpose: key ring that signs content-file URLs (valid 12-13 hours: rounded up to the hour) and the editor's",
    '#   upload URLs (separate derived keys, D-069), as id=base64,… with the current key first (D-058). Rotate in three steps: (1) add the new key SECOND and restart every',
    '#   server; (2) when every server runs that ring, move the new key first and restart every server; (3) remove the',
    '#   old key at least 13 hours 5 minutes after the last step-2 restart (the longest grant lifetime plus the 5',
    '#   minutes of clock skew verification allows). A server whose ring lacks the new key refuses its file URLs.',
    '# Secret: yes. Default: none, required. The example key is readable text, so production refuses it.',
  ],
].map((lines) => lines.join('\n'));
