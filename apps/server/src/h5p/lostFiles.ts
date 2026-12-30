/**
 * lostFiles — finds the places of an activity that a stored save has left without their file, and tells the request
 * that saved it.
 *
 * Why: a form can name a file that no longer exists: an upload past its lifetime, a pasted or removed file past its
 *      day. Lumi stores the activity all the same and empties the place, or the stored version goes on naming the file.
 *      The author must learn which piece it was. What Lumi did cannot be asked of Lumi, so the places the form named a
 *      file in are looked at again once the save is stored, and compared with the files the activity has in use.
 * Spec: H5P-004, H5P-006, UD-013
 * Invariants:
 *   - Only a place the submitted form named a file in can be lost. A place that was empty before the save is not, so an
 *     activity that has been without its file for long is quiet once the place is empty.
 *   - A web address is no file, also one without a scheme that Lumi leaves as it is.
 *   - The unedited original of a picture that was cropped is no lost file: the picture itself is there, and nobody sees
 *     a difference before the author edits it again.
 *   - The save is stored when it is looked at, so a look that fails tells nothing and never becomes an error answer.
 *   - PRIVACY: `params` holds the author's own words. Nothing of a lost file goes into the log.
 * Collaborators: ./editorSaveSteps.ts (finds them after the write), ./savedFilePathGuard.ts (the references),
 *   ./lostFileMessages.ts (the words), ../http/routes/contentRoutes.ts (answers with them),
 *   ../learningDesign/collaboration/copyFormFiles.ts (looks before a new version is stored).
 * Tests: apps/server/test/http/lostFiles.int.test.ts, apps/server/test/h5p/lostFilesLook.test.ts,
 *   apps/server/test/learningDesign/collaboration/copyOfLostFile.int.test.ts
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import type { FileReference } from './savedFilePathGuard.js';

/** A place in an activity whose file is gone. */
export interface LostFile {
  /** Where the file belongs, as Lumi's scanner gives it, e.g. `$.questions[0].params.media`. */
  readonly jsonPath: string;
  /** The media type the form gives, e.g. `image/png` (untrusted). */
  readonly mimeType: string | undefined;
  /** The whole parameters, for the names of the pieces around the place. */
  readonly params: unknown;
}

// UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/ContentStorer.ts
// (isUrl): what Lumi takes for a web address without a scheme, whose path it leaves although no file has the name.
const isWebAddress = (path: string, mimeType?: string): boolean =>
  /^https?:\/\//i.test(path) ||
  /^[^./]+?\.[^./]+\/.+$/.test(path) ||
  mimeType?.toLowerCase() === 'video/youtube';

/**
 * Tells whether a place is H5P's unedited original of a cropped picture.
 * @param place - A place that names a file.
 * @param place.jsonPath - Where it is, as Lumi's scanner gives it.
 * @returns True for the original, which nobody sees before the author edits the picture again.
 */
export const isUneditedOriginal = ({ jsonPath }: { readonly jsonPath: string }): boolean =>
  jsonPath.endsWith('.originalImage');

/**
 * Finds the places whose file is gone.
 * @param references - The places a form names a file in; each is looked at as its parameters are now, so after a save
 *   as Lumi's save has left them.
 * @param params - The parameters they are in.
 * @param there - The paths that name a file; after a save the activity's files in use.
 * @returns One entry for each place that is empty or names no file, in the order of the parameters.
 * @spec H5P-006
 */
export function findLostFiles(
  references: readonly FileReference[],
  params: unknown,
  there: readonly string[],
): LostFile[] {
  const has = new Set(there);
  return references.flatMap(({ context, mimeType: given }) => {
    // WHY: the form gives the type, and a request made by hand can hold anything there.
    const mimeType = typeof given === 'string' ? given : undefined;
    const path = String((context.params as { path?: unknown }).path ?? '');
    const found = path !== '' && (has.has(path) || isWebAddress(path, mimeType));
    if (found || isUneditedOriginal(context)) return [];
    return [{ jsonPath: context.jsonPath, mimeType, params }];
  });
}

const tracked = new AsyncLocalStorage<LostFile[]>();

/**
 * Runs a save and collects the places it left without their file.
 * @param lost - The list that receives them.
 * @param run - The save.
 * @returns What `run` returns.
 * @example
 * const lost: LostFile[] = [];
 * const id = await trackLostFiles(lost, () => editor.saveOrUpdateContent(contentId, …));
 * @spec H5P-006
 */
export const trackLostFiles = <T>(lost: LostFile[], run: () => Promise<T>): Promise<T> =>
  tracked.run(lost, run);

/**
 * Looks for lost files right after a stored save, when the request that runs it asked (`trackLostFiles`), and tells it.
 * @param references - The places the submitted form named a file in.
 * @param params - The submitted parameters, as Lumi's save left them.
 * @param listInUse - Lists the files the activity has in use.
 * @param onFailed - Told the kind of failure when they could not be listed; the save's answer stays.
 */
export async function noteLostFiles(
  references: readonly FileReference[],
  params: unknown,
  listInUse: () => Promise<string[]>,
  onFailed?: (kind: string) => void,
): Promise<void> {
  const lost = tracked.getStore();
  if (!lost || references.length === 0) return;
  try {
    lost.push(...findLostFiles(references, params, await listInUse()));
  } catch (error) {
    onFailed?.(error instanceof Error ? error.name : 'unknown');
  }
}
