/**
 * refusalDetails — what the answer to a refused request carries beside its code and message: the findings of a blocked
 * publish or save, the pieces without a file of a new version that was not made, or the fingerprint of the stored
 * activity when a form is older than it.
 *
 * Why: the editor page needs these to show the author what to fix, or to ask and then send the save again. Each belongs
 *      to one error class, and ./h5pErrorResponse.ts only puts them into the answer.
 * Spec: PROD-003, PROD-007, PROD-013
 * Invariants:
 *   - `findings` are the server's own (PROD-003); `lostFiles` are lines in the person's language (PROD-007).
 *   - SECURITY: `stored` is there only on `hvl:content-outdated`, which only a person who may edit can meet.
 * Collaborators: ./h5pErrorResponse.ts, ../content/PublishBlockedError.ts, ../content/ContentOutdatedError.ts,
 *   ../learningDesign/collaboration/FilesGoneError.ts, ../h5p/lostFileMessages.ts.
 * Tests: apps/server/test/http/api/publishRoutes.int.test.ts, apps/server/test/content/outdatedSave.int.test.ts,
 *   apps/server/test/learningDesign/collaboration/copyOfLostFile.int.test.ts
 */
import type { CoveredFinding } from '../content/acknowledgementCoverage.js';
import { ContentOutdatedError } from '../content/ContentOutdatedError.js';
import { PublishBlockedError } from '../content/PublishBlockedError.js';
import { goneFileErrors, type LostFileMessage } from '../h5p/lostFileMessages.js';
import type { PieceTitle } from '../h5p/pieceTitle.js';
import type { Locale } from '../i18n/translate.js';
import { FilesGoneError } from '../learningDesign/collaboration/FilesGoneError.js';

/** The parts of an error answer that only some refusals have. */
export interface RefusalDetails {
  /** Only on a blocked publish or save: every current finding with its acknowledgement (PROD-003). */
  findings?: readonly CoveredFinding[];
  /** Only when a new version was not made because files are gone: the pieces without a file (PROD-007). */
  lostFiles?: readonly LostFileMessage[];
  /** Only on a save from an outdated form: the fingerprint of the version that is stored now (PROD-013). */
  stored?: string;
}

/**
 * The details of a refusal.
 * @param error - What a route threw.
 * @param locale - The language of the lines.
 * @param pieceTitle - Names a piece as the editor's list does.
 * @returns The details, empty for an error that has none.
 */
export function refusalDetails(error: unknown, locale: Locale, pieceTitle?: PieceTitle): RefusalDetails {
  if (error instanceof PublishBlockedError) return { findings: error.findings };
  if (error instanceof FilesGoneError) return { lostFiles: goneFileErrors(error.lost, locale, pieceTitle) };
  return error instanceof ContentOutdatedError ? { stored: error.stored } : {};
}
