/**
 * ContentOutdatedError — the 409 refusal of a save whose form is older than the stored activity; it carries the
 * fingerprint of the version that is stored now.
 *
 * Why: «Lagre likevel» (Save anyway) may replace only the version the author was asked about. The editor page sends the
 *      fingerprint of this answer with the save it repeats, so a third save in between makes the server ask again (D-248).
 * Spec: PROD-013, H5P-006
 * Invariants:
 *   - Status, message key and machine code come from ../http/authErrors.ts.
 *   - SECURITY: raised only for a person who may edit the activity (./PublishedSaveGate.ts).
 * Collaborators: ./PublishedSaveGate.ts (raises it), ./contentFingerprint.ts, ../http/refusalDetails.ts (the answer).
 * Tests: apps/server/test/content/outdatedSave.int.test.ts
 */
import { AUTH_ERRORS } from '../http/authErrors.js';
import { HttpError } from '../http/HttpError.js';

const CODE = 'hvl:content-outdated';

/** The form builds on a version that is no longer the stored one (409). */
export class ContentOutdatedError extends HttpError {
  /**
   * @param stored - The fingerprint of the version that is stored now.
   */
  constructor(readonly stored: string) {
    super(AUTH_ERRORS[CODE][0], AUTH_ERRORS[CODE][1], {}, CODE);
    this.name = 'ContentOutdatedError';
  }
}
