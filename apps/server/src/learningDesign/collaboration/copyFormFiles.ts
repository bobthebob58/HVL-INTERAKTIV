/**
 * copyFormFiles — looks for every file that the form of a «Lagre som ny versjon» (Save as a new version) names,
 * before anything is stored.
 *
 * Why: a form can name an upload whose lifetime is over although the activity it was opened from has the file; the new
 *      version takes the file from there. And it can name a file that is gone everywhere. The check of a finished copy
 *      (./copyVerification.ts) would only see that something is missing, and «try again» would never help, so the
 *      author is told which pieces it is and no new version is made.
 * Spec: PROD-007, PROD-013, H5P-004, H5P-006
 * Invariants:
 *   - Nothing is stored here, and the parameters passed in are not changed.
 *   - A file the source activity has, in use or removed in the last 24 hours, is named by its own name, so the copy's
 *     plan (./pasteSourceRewrite.ts) copies it like every other file of the source.
 *   - Only an answer that a file is not there makes it gone. An upload that cannot be looked for counts as there, and
 *     the save then meets the fault; any other fault ends the copy.
 *   - A piece that was pasted, copied in the same open form and pasted again is looked for in the innermost activity its
 *     path names, as an ordinary save stores it (`nameInnermostSources`).
 *   - A form with a path the editor's guard refuses (../../h5p/savedFilePathGuard.ts) is not looked through. The save
 *     that follows refuses it before it stores anything, so the copy answers as an ordinary save does.
 *   - A form with more uploads and pasted files than one activity may hold is refused before one of them is looked for,
 *     and each name is looked for once. The paths are counted before the source's own files get their own names, so one
 *     file under two paths counts twice here and once in the save that follows.
 *   - SECURITY: whether another activity has a file is told only to a person who may copy that activity. Every other
 *     paste is left for the guard to refuse.
 *   - The unedited original of a cropped picture is left out without a word, as at an ordinary save: the picture itself
 *     is there.
 * Collaborators: ./ContentDuplicator.ts (the caller), ../../h5p/ownFileNames.ts, ../../h5p/lostFiles.ts,
 *   ../../h5p/savedFilePathGuard.ts, ../../h5p/activityFileBudget.ts (the limit), ./FilesGoneError.ts,
 *   ./duplicateRules.ts, ../../h5p/pasteSourcePaths.ts.
 * Tests: apps/server/test/learningDesign/collaboration/copyFormFiles.test.ts,
 *   apps/server/test/learningDesign/collaboration/copyOfLostFile.int.test.ts,
 *   apps/server/test/learningDesign/collaboration/copyOfPasteOfPaste.int.test.ts,
 *   apps/server/test/learningDesign/collaboration/copyOfEndedUpload.int.test.ts
 */
import type { ContentFileScanner, ContentParameters } from '@lumieducation/h5p-server';
import type { HvlH5PEditor } from '../../h5p/HvlH5PEditor.js';
import type { HvlH5pUser } from '../../h5p/HvlH5pUser.js';
import { ACTIVITY_FILE_LIMITS, activityFilesOverLimit } from '../../h5p/activityFileBudget.js';
import { findLostFiles, isUneditedOriginal } from '../../h5p/lostFiles.js';
import { askedOnce, nameOwnFiles } from '../../h5p/ownFileNames.js';
import { parsePasteSourcePath } from '../../h5p/pasteSourcePaths.js';
import type { ContentAccessRepository } from '../../h5p/permissions/ContentAccessRepository.js';
import { isAllowedFilePath, nameInnermostSources } from '../../h5p/savedFilePathGuard.js';
import { mayDuplicate } from './duplicateRules.js';
import { FilesGoneError } from './FilesGoneError.js';
import type { CopySource } from './pasteSourceRewrite.js';

/** What the look for a form's files uses. */
export interface FormFileTools {
  readonly scanner: ContentFileScanner;
  readonly editor: Pick<HvlH5PEditor, 'contentManager' | 'temporaryFileManager'>;
  /** The activity facts the right to copy is decided on. */
  readonly access: ContentAccessRepository;
}

/**
 * Finds the files of a form that is saved as a new version.
 * @param tools - Lumi's scanner and managers, and the activity facts.
 * @param form - The form's parameters, its library, and the source activity with its files.
 * @param user - The person saving, in the account view.
 * @returns A clone of the parameters that names the source's files by their own names. When the editor's guard
 *   will refuse one of its paths, only a paste of a paste is rewritten.
 * @throws FilesGoneError (409 `hvl:copy-files-gone`) with the places whose file is gone everywhere; H5pError 413
 *   `hvl:activity-files-over-limit` when the form names more uploads and pasted files than one activity may hold.
 * @spec PROD-007
 */
export async function copyFormFiles(
  { scanner, editor, access }: FormFileTools,
  { params: given, library, sourceId, sourceFiles }: CopySource,
  user: HvlH5pUser,
): Promise<ContentParameters> {
  const params = structuredClone(given) as ContentParameters;
  const references = nameInnermostSources(await scanner.scanForFiles(params, library));
  if (!references.every(isAllowedFilePath)) return params;
  const toLookFor = references.filter((one) => one.temporary || parsePasteSourcePath(one.filePath));
  if (new Set(toLookFor.map((one) => one.filePath)).size > ACTIVITY_FILE_LIMITS.files)
    throw activityFilesOverLimit();
  const there = new Set(sourceFiles);
  const pathAt = ({ context }: (typeof references)[number]) => (context.params as { path: string }).path;
  const hasUpload = askedOnce((file) => editor.temporaryFileManager.fileExists(file, user).catch(() => true));
  const hasPasted = askedOnce(async (path) => {
    const paste = parsePasteSourcePath(path);
    // WHY: a paste from the source itself has its own name by now when the source has the file.
    if (!paste || paste.sourceId.toLowerCase() === sourceId.toLowerCase()) return false;
    if (!mayDuplicate(user, await access.factsFor(paste.sourceId))) return true;
    return editor.contentManager.contentFileExists(paste.sourceId, paste.file);
  });
  await nameOwnFiles(references, sourceId, (file) => Promise.resolve(there.has(file)), hasUpload);
  for (const reference of references) {
    // WHY: `temporary` is what the form said; a path without its `#tmp` is the source's file now.
    const path = pathAt(reference);
    const upload = reference.temporary && path !== reference.filePath;
    if (upload ? await hasUpload(reference.filePath) : await hasPasted(path)) there.add(path);
  }
  for (const reference of references)
    if (isUneditedOriginal(reference.context) && !there.has(pathAt(reference)))
      (reference.context.params as { path: string }).path = '';
  const lost = findLostFiles(references, params, [...there]);
  if (lost.length > 0) throw new FilesGoneError(lost);
  return params;
}
