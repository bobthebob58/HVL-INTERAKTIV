/**
 * faultReason — the one word that says why something could not be completed, for the log.
 *
 * Why: operations must be able to tell a missing file from a storage that dropped the connection. The error a request
 *      ends with is one of ours, with fixed words, and the logger writes no `cause`; so the cause's own identifier is
 *      copied, and nothing else of it.
 * Spec: NFR-006, DATA-009
 * Invariants:
 *   - The word is the cause's `errorId`, `code`, `reason` or `name`, the first that is a short word, or `unknown`. The
 *     `reason` is there for an error of ours that this function already gave one.
 *   - PRIVACY: an author chooses file names, and a message, a replacement, a path or a storage key can hold one. Only
 *     the four fields in which programs keep a fixed identifier are read (DATA-009).
 * Collaborators: ./PackageFailedError.ts, ./SaveNotStoredError.ts and
 *   ../learningDesign/collaboration/ContentDuplicator.ts (the callers), ../logging/errorSummary.ts (writes `reason`).
 * Tests: apps/server/test/h5p/PackageFailedError.test.ts, apps/server/test/h5p/SaveNotStoredError.test.ts
 */

/** What an identifier looks like: letters, digits, dot, dash, underscore or colon, and not many of them. */
const SHORT_WORD = /^[\w.:-]{1,64}$/;

/**
 * Gives the short reason of a fault.
 * @param cause - What stopped the work; anything can be thrown.
 * @returns One word that names no file and no person, e.g. `ECONNRESET`, or `unknown`.
 * @spec NFR-006, DATA-009
 */
export function reasonOf(cause: unknown): string {
  if (typeof cause !== 'object' || cause === null) return 'unknown';
  // Lumi's H5pError has an `errorId`, a system error a `code`, a storage client's error a `name`.
  const { errorId, code, reason, name } = cause as Record<string, unknown>;
  const words = [errorId, code, reason, name].filter((word) => typeof word === 'string');
  return words.find((word) => SHORT_WORD.test(word)) ?? 'unknown';
}
