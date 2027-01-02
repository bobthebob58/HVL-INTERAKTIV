/**
 * pasteSourcePaths — reads and writes Lumi's paste-source file paths `../<contentId>/<file>`.
 *
 * Why: when a saved activity refers to a file as `../<sourceId>/<file>`, Lumi copies that file from the other
 *      activity into the one being saved (ContentStorer.copyFilesFromPasteSource). H5P's copy and paste in the
 *      editor produces such paths, and the duplicator writes them on purpose (D-092). Both the editor's guard and
 *      the duplicator must recognise exactly the paths Lumi recognises, so the pattern lives here once.
 * Spec: PROD-007, SEC-008
 * Invariants:
 *   - `parsePasteSourcePath` matches what Lumi matches, `../content/<id>/…` included, and nothing else.
 *   - SECURITY: Lumi copies the file of a paste of a paste, `../<id>/../<other id>/<file>`, from the innermost activity.
 *     `innermostPastePath` leaves only that activity in the path, so the right to copy is asked of the one Lumi copies
 *     from (D-248). `parsePasteSourcePath` reads such a path as the first activity and a file with `..` in its name,
 *     and the guard refuses every such name; so a path that was not rewritten is never copied from.
 *   - `fitsLumiFilePattern` is Lumi's own file-name pattern: a stored name outside it (spaces, æøå from an imported
 *     package) is never copied by Lumi, so the duplicator copies it itself (D-092).
 * Collaborators: ./contentIds.ts, ./savedFilePathGuard.ts, ../learningDesign/collaboration/pasteSourceRewrite.ts.
 * Tests: apps/server/test/h5p/pasteSourcePaths.test.ts
 */
import { isContentUuid } from './contentIds.js';

// UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/ContentStorer.ts
// (pastedFilePattern) holds the first pattern, and the second is its last part. They must be the same as Lumi's: the
// test of this file reads Lumi's pattern and fails when the two differ. It also asks Lumi's own save which activity a
// paste of a paste is copied from (pastedFileSource), and fails when `innermostPastePath` leaves another.
const LUMI_PASTE_SOURCE = /^\.\.\/(content\/)?([\w\-._]+)\/([\w\-./!()@]+)$/;
const LUMI_FILE_NAME = /^[\w\-./!()@]+$/;

/** A file of another activity, as a paste-source path names it. */
export interface PasteSource {
  /** The other activity's ID as the path gives it (untrusted; not necessarily a UUID). */
  readonly sourceId: string;
  /** The file's name in that activity, e.g. `images/diagram-1a2B3c4D.png` (untrusted; may contain `..`). */
  readonly file: string;
}

/**
 * Reads a file path in Lumi's paste-source form.
 * @param path - A file reference's path, without a `#tmp` suffix (as ContentFileScanner reports it).
 * @returns The activity the path names first and the rest as the file; what Lumi would copy when the file has no `..`.
 *   `undefined` when Lumi would not treat the path as a paste.
 */
export function parsePasteSourcePath(path: string): PasteSource | undefined {
  const match = LUMI_PASTE_SOURCE.exec(path);
  if (!match) return undefined;
  const [, , sourceId = '', file = ''] = match;
  return { sourceId, file };
}

/**
 * Takes away the activities in front of the innermost one in the path of a piece that was pasted, copied in the same
 * open form and pasted again.
 * @param path - A file reference's path, without a `#tmp` suffix.
 * @returns The path from the innermost activity on. An activity in front is taken away only when it is an activity's
 *   ID and another step `../` follows; from the first part that is anything else, the path is left as it is.
 * @example
 * innermostPastePath('../<id>/../<other id>/images/a.png'); // '../<other id>/images/a.png'
 * @spec PROD-007, SEC-008
 */
export function innermostPastePath(path: string): string {
  const parts = path.split('/');
  let start = 0;
  // WHY: one walk from left to right, so a very long path costs no more than its length.
  while (parts[start] === '..') {
    const id = parts[start + 1] === 'content' ? start + 2 : start + 1;
    if (!isContentUuid(parts[id]) || parts[id + 1] !== '..') break;
    start = id + 1;
  }
  return parts.slice(start).join('/');
}

/**
 * Builds the paste-source path that makes Lumi copy a file of another activity on save.
 * @param sourceId - The source activity's ID.
 * @param file - The file's name in the source.
 * @returns `../<sourceId>/<file>`.
 */
export const pasteSourcePath = (sourceId: string, file: string): string => `../${sourceId}/${file}`;

/**
 * Tells whether Lumi would copy a file of this name from a paste source.
 * @param file - A stored file name.
 * @returns True when the name fits Lumi's pattern (ASCII letters, digits and `_ - . / ! ( ) @` only).
 */
export const fitsLumiFilePattern = (file: string): boolean => LUMI_FILE_NAME.test(file);
