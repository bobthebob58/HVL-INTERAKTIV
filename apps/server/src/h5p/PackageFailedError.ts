/**
 * PackageFailedError — the fault of a package download that could not be completed, with a short reason for the log.
 *
 * Why: operations must be able to tell a missing file from a storage that dropped the connection. The logger writes an
 *      error's own properties but not its `cause`, and what stopped the package can name a file or carry the status of
 *      a refusal, so the download fails with this error instead.
 * Spec: H5P-006, NFR-006, DATA-009
 * Invariants:
 *   - `reason` is the cause's `errorId`, `code` or `name`, the first that is a short word, or `unknown`. No other part
 *     of the cause is copied.
 *   - It carries no status and no code of a refusal, so ../http/h5pErrorResponse.ts treats it as a fault.
 * Collaborators: ./packageFiles.ts and ../http/routes/packageDownloadRoutes.ts (the callers),
 *   ../logging/redactPersonalData.ts (what the log keeps of an error).
 * Tests: apps/server/test/h5p/PackageFailedError.test.ts, apps/server/test/http/packageDownloadFaults.int.test.ts,
 *   apps/server/test/http/packageDownloadChangedFile.int.test.ts
 */

/** What an identifier looks like: letters, digits, dot, dash, underscore or colon, and not many of them. */
const SHORT_WORD = /^[\w.:-]{1,64}$/;

/**
 * PRIVACY: an author chooses file names, and a message, a replacement, a path or a storage key can hold one. Only the
 * three fields in which programs keep a fixed identifier are read (DATA-009).
 */
function reasonOf(cause: unknown): string {
  if (typeof cause !== 'object' || cause === null) return 'unknown';
  // Lumi's H5pError has an `errorId`, a system error a `code`, a storage client's error a `name`.
  const { errorId, code, name } = cause as Record<string, unknown>;
  const words = [errorId, code, name].filter((word) => typeof word === 'string');
  return words.find((word) => SHORT_WORD.test(word)) ?? 'unknown';
}

/** A package that could not be completed. */
export class PackageFailedError extends Error {
  /** Why, in one word that names no file and no person; the logger writes it. */
  readonly reason: string;

  /**
   * @param cause - What stopped the package; it stays on the error, but the logger does not write it.
   * @spec NFR-006, DATA-009
   */
  constructor(cause: unknown) {
    super('the package could not be completed', { cause });
    this.name = 'PackageFailedError';
    this.reason = reasonOf(cause);
  }

  /**
   * Gives the fault for whatever stopped a package.
   * @param error - What stopped it.
   * @returns `error` itself when it is already such a fault, else a new one with `error` as its cause.
   * @spec NFR-006
   */
  static from(error: unknown): PackageFailedError {
    return error instanceof PackageFailedError ? error : new PackageFailedError(error);
  }
}
