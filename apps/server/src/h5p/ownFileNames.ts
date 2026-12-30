/**
 * ownFileNames — writes a file of the activity that is being saved as its own name, when the form names it as a file
 * pasted from another activity.
 *
 * Why: H5P's copy and paste gives a file the path `../<activity>/<file>`, also inside one activity, and the open form
 *      keeps that path and sends it at every save. Lumi then uses the stored file only when the version before names it;
 *      otherwise it stores a new copy at each save. Each copy is a removed file after the next save, and enough of them
 *      would pass the limit on removed files (./storage/removedFileDeletion.ts), which deletes the oldest first: the file
 *      itself, the only one the form names. Written as its own name, the file is used as it is.
 * Spec: H5P-004, H5P-006
 * Invariants:
 *   - Only a file the activity has is named so: one in use, or one a save removed in the last 24 hours when the caller
 *     asks for those too (./storage/removedFiles.ts). The path of a file it does not have is left, and Lumi empties it.
 *   - The path becomes what Lumi itself writes when the version before names the file.
 *   - An upload (`#tmp`), a file of another activity and a new activity's files are left alone.
 *   - SECURITY: it takes the references ./savedFilePathGuard.ts has allowed, and the name it writes is one the form may
 *     send by itself.
 * Collaborators: ./editorSaveSteps.ts (the caller), ./savedFilePathGuard.ts, ./pasteSourcePaths.ts.
 * Tests: apps/server/test/h5p/ownFileNames.test.ts, apps/server/test/http/removedFilePastedBack.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/pastedVideo.int.test.ts
 */
import { parsePasteSourcePath } from './pasteSourcePaths.js';
import type { FileReference } from './savedFilePathGuard.js';

/**
 * Writes the activity's own files as their own names, in the parameters the references point into.
 * @param references - The file references of the parameters.
 * @param contentId - The activity that is being saved, in any letter case; undefined for a new one.
 * @param hasFile - Whether the activity has a file with this name.
 * @throws What `hasFile` throws; some paths may be written by then, and the save must end.
 * @example
 * // `../<contentId>/images/a.png` becomes `images/a.png`
 * await nameOwnFiles(references, contentId, (file) => contentManager.contentFileExists(contentId, file));
 * @spec H5P-006
 */
export async function nameOwnFiles(
  references: readonly FileReference[],
  contentId: string | undefined,
  hasFile: (file: string) => Promise<boolean>,
): Promise<void> {
  if (contentId === undefined) return;
  for (const { filePath, temporary, context } of references) {
    const source = temporary ? undefined : parsePasteSourcePath(filePath);
    if (source === undefined || source.sourceId.toLowerCase() !== contentId.toLowerCase()) continue;
    if (await hasFile(source.file)) (context.params as { path: string }).path = source.file;
  }
}
