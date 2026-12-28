/**
 * redactPersonalData — removes personal data and credentials from anything about to be logged.
 *
 * Why: logs are copied, shipped and kept for 30 days, so they must never hold names, e-mail addresses,
 *      Feide IDs, LTI subjects, tokens or learners' answers (DATA-009). Redaction by key name at any
 *      depth is safer than a fixed list of paths, because new log calls cannot forget a path.
 * Spec: DATA-009, NFR-006
 * Invariants:
 *   - Keys are matched case-insensitively, ignoring `-` and `_` (so `ID_Token` = `idToken`).
 *   - Keys that contain `feide`, keys ending in a sensitive word (`authToken`, `userEmail`, `ltiSubject`,
 *     `S3_SECRET_ACCESS_KEY`, `privateKeyEncrypted`, `codeVerifier`) and Feide attribute names are redacted too.
 *   - OIDC `state`/`nonce`, session IDs, CSRF tokens, file grants and client IP addresses are redacted.
 *   - Every string value goes through `redactText` (credentials and e-mail addresses inside text).
 *   - Input objects are never mutated; cycles are replaced by "[Circular]" instead of recursing forever.
 *   - An error, wherever it stands, is reduced to a fixed list of its fields (./errorSummary.ts), because a name can be
 *     in any other; under the key `err`, something thrown that is no error is reduced to its kind.
 * Collaborators: ./logger.ts (applies it to every log record and argument), ./redactText.ts, ./errorSummary.ts.
 * Tests: apps/server/test/logging/logger.test.ts, apps/server/test/logging/loggerMessages.test.ts,
 *   apps/server/test/logging/errorSummary.test.ts
 */
import { isError, summariseError, summariseThrown } from './errorSummary.js';
import { REDACTED, redactText } from './redactText.js';

/**
 * Key names whose values are always removed (normalised: lower case, no `-` or `_`).
 * The first eight come from DATA-009 (its `feide*` entry is matched by prefix in `isSensitiveKey`);
 * the rest are the same data under other common names.
 */
export const SENSITIVE_KEYS: ReadonlySet<string> = new Set([
  'authorization',
  'cookie',
  'ltik',
  'idtoken',
  'email',
  'name',
  'sub',
  'response',
  // PRIVACY: aliases of the DATA-009 list that HTTP, OIDC and LTI libraries use for the same data.
  'setcookie',
  'accesstoken',
  'refreshtoken',
  'password',
  'secret',
  'clientsecret',
  'secretaccesskey',
  'privatekey',
  'givenname',
  'familyname',
  'displayname',
  'mail',
  'ltisub',
  'subject',
  'token',
  'jwt',
  'apikey',
  'xapikey',
  'clientassertion',
  'idtokenhint',
  'loginhint',
  'credentials',
  'nin',
  'personnummer',
  'fodselsnummer',
  // PRIVACY: body parsers attach the raw request text to their errors (`err.body`); answers and names can be in
  // it (DATA-009).
  'body',
  'rawbody',
  // SECURITY: OIDC login values, the portal session and CSRF token, and signed file grants (D-057, D-058).
  'state',
  'nonce',
  'codeverifier',
  'sid',
  'sessionid',
  'txid',
  'csrf',
  'grant',
  'ltimessagehint',
  // PRIVACY: client addresses (DATA-009); the audit log keeps only a keyed hash (D-064).
  'ip',
  'ips',
  'remoteaddress',
  'xforwardedfor',
  'xrealip',
  'forwarded',
  'useridsec',
]);

/** Endings that mark a key as sensitive whatever comes before them (`authToken`, `userEmail`, `ltiSubject`). */
export const SENSITIVE_SUFFIXES: readonly string[] = [
  'token',
  'secret',
  'password',
  'passwd',
  'email',
  'emailaddress',
  'apikey',
  'subject',
  'accesskey',
  'privatekey',
  'cookie',
  'authorization',
  'nin',
  // SECURITY: `privateKeyEncrypted`, `idTokenEncrypted`: ciphertext is useless alone but never belongs in logs.
  'encrypted',
  'verifier',
  'nonce',
  'csrf',
];

// PRIVACY: Feide attribute names for the Feide ID, legal name and national ID number (DATA-002).
const FEIDE_ATTRIBUTES = new Set(['edupersonprincipalname', 'noredupersonlegalname', 'noredupersonnin']);

/** The key under which every log record carries what was thrown. */
const ERROR_KEY = 'err';

const normalise = (key: string): string => key.toLowerCase().replace(/[-_\s]/g, '');

/**
 * Tells whether a key's value must be redacted.
 * @param key - Object key as written by the caller.
 * @returns True for DATA-009 keys and their aliases, keys ending in a sensitive word, and any key that
 *   names Feide (including claim URIs such as `https://n.feide.no/claims/nin`).
 */
export function isSensitiveKey(key: string): boolean {
  const k = normalise(key);
  return (
    SENSITIVE_KEYS.has(k) ||
    FEIDE_ATTRIBUTES.has(k) ||
    k.includes('feide') ||
    SENSITIVE_SUFFIXES.some((suffix) => k.endsWith(suffix))
  );
}

/**
 * Returns a deep copy of `value` with sensitive keys and embedded credentials redacted.
 * @param value - Anything: objects, arrays, errors, strings, numbers.
 * @param seen - Objects already visited (internal, for cycle detection).
 * @returns The redacted copy (primitives other than strings are returned as they are).
 */
export function redactPersonalData(value: unknown, seen: WeakSet<object> = new WeakSet()): unknown {
  if (typeof value === 'string') return redactText(value);
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return '[Circular]';
  if (Buffer.isBuffer(value) || value instanceof Date) return value;
  // PRIVACY: an error can hold a name in any field, in its message and in its stack; only a fixed list is kept (D-229).
  if (isError(value)) return summariseError(value);
  // WHY: only objects on the current path count as visited, so a shared (non-cyclic) object is kept.
  seen.add(value);
  try {
    if (Array.isArray(value)) return value.map((item) => redactPersonalData(item, seen));
    return Object.fromEntries(
      Object.entries(value).map(([key, v]) => {
        // PRIVACY: a text or an object that was thrown can hold a name as an error can (D-229).
        if (key === ERROR_KEY) return [key, summariseThrown(v)];
        return [key, isSensitiveKey(key) ? REDACTED : redactPersonalData(v, seen)];
      }),
    );
  } finally {
    seen.delete(value);
  }
}
