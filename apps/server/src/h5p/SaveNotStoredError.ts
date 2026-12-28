/**
 * SaveNotStoredError — the fault of a save that could not be stored whole, with a short reason for the log.
 *
 * Why: when a file cannot be copied, the save changes nothing and its author is asked to try again (D-230). What stopped
 *      it can name the author's file, or carry the status of a missing one although nothing the author asked for is
 *      missing, so the save fails with this error instead.
 * Spec: H5P-006, NFR-006, DATA-009
 * Invariants:
 *   - The words are fixed, and `reason` is the one word ./faultReason.ts takes from the cause.
 *   - It carries no status and no code of a refusal, so ../http/h5pErrorResponse.ts answers it as a fault (500
 *     `internal`), which the editor turns into «try again», and ../http/h5pErrorHandler.ts logs it once.
 * Collaborators: ./wholeSave.ts (raises it), ./faultReason.ts, ../logging/errorSummary.ts (what the log keeps).
 * Tests: apps/server/test/h5p/SaveNotStoredError.test.ts, apps/server/test/http/saveStorageFaults.int.test.ts
 */
import { reasonOf } from './faultReason.js';

/** A save that changed nothing because one of its files could not be copied. */
export class SaveNotStoredError extends Error {
  /** Why, in one word that names no file and no person; the logger writes it. */
  readonly reason: string;

  /**
   * @param cause - What stopped the save; it stays on the error, but the logger does not write it.
   * @spec NFR-006, DATA-009
   */
  constructor(cause: unknown) {
    super('the save could not be stored', { cause });
    this.name = 'SaveNotStoredError';
    this.reason = reasonOf(cause);
  }
}
