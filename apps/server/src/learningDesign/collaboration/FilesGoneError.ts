/**
 * FilesGoneError — the 409 refusal of «Lagre som ny versjon» (Save as a new version) from a form that names files that
 * no longer exist; it carries the places, so the answer can list them.
 *
 * Why: trying again would not bring a file back, so the author must learn which pieces to give a new file or remove.
 *      The answer keeps the usual shape and adds `lostFiles` (../../http/h5pErrorResponse.ts), the list an ordinary
 *      save answers with.
 * Spec: PROD-007, PROD-013, H5P-006, UD-013
 * Invariants:
 *   - Status, message and code are those of `hvl:copy-files-gone` (../../http/learningDesignErrors.ts).
 *   - PRIVACY: `lost` holds the author's own parameters. A refusal is logged by its code only
 *     (../../http/h5pErrorHandler.ts).
 * Collaborators: ./copyFormFiles.ts (raises it), ../../h5p/lostFiles.ts, ../../http/h5pErrorResponse.ts.
 * Tests: apps/server/test/learningDesign/collaboration/copyOfLostFile.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/saveAsCopyLostFile.browser.int.test.ts
 */
import type { LostFile } from '../../h5p/lostFiles.js';
import { HttpError } from '../../http/HttpError.js';
import { learningDesignError } from '../../http/learningDesignErrors.js';

/** A new version was not made, because files its form names no longer exist (409). */
export class FilesGoneError extends HttpError {
  /**
   * @param lost - The places without a file; at least one.
   */
  constructor(readonly lost: readonly LostFile[]) {
    const { status, messageKey, errorCode } = learningDesignError('hvl:copy-files-gone');
    super(status, messageKey, {}, errorCode);
    this.name = 'FilesGoneError';
  }
}
