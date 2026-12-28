/**
 * StoredFileChangedError — ends the reading of a stored file that was replaced or removed while it was read.
 *
 * Why: a large file is read in several requests. When its author saves the activity in between, the rest belongs to
 *      another version or is gone, and the reader must never get bytes of two versions. That is ordinary use and no
 *      fault of the storage, so it has an error of its own (D-228).
 * Spec: H5P-004, NFR-006, DATA-009
 * Invariants:
 *   - PRIVACY: the words are fixed, and neither the object's key nor the storage's error is on it: a key holds a file
 *     name, which its author chose (DATA-009).
 *   - The status is that of a missing file, so ../../http/h5pErrorHandler.ts does not log it as a fault of the server.
 * Collaborators: ./storedFilePieces.ts (raises it), ../faultReason.ts (takes `code` as the reason in the log).
 * Tests: apps/server/test/h5p/storage/storedFileFaults.test.ts,
 *   apps/server/test/http/storedFileChanged.int.test.ts, apps/server/test/http/packageDownloadChangedFile.int.test.ts
 */

/** A stored file was replaced or removed while it was read. */
export class StoredFileChangedError extends Error {
  /** The fixed identifier of this error; the log line of a package download or a save gives it as the reason. */
  readonly code = 'stored-file-changed';
  /** HTTP status for the error handler: the version that was being read is no longer there. */
  readonly status = 404;

  /** Creates the error with its fixed words. */
  constructor() {
    super('the stored file changed while it was read');
    this.name = 'StoredFileChangedError';
  }
}
