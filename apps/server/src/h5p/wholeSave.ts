/**
 * wholeSave — makes Lumi's save store an activity with all its files, or change nothing.
 *
 * Why: Lumi's `ContentStorer.addOrUpdateContent` hands over the parameters first and copies the files afterwards. When a
 *      file cannot be copied it empties the reference to it, goes on and reports the save as done: the author would
 *      lose the file without a word, and an existing activity its earlier file too. So the write of an existing
 *      activity's parameters is held back here until every file is in place, and a fault that Lumi keeps to itself is
 *      remembered on its way past (D-230). Everything the save does passes through Lumi's two managers, which is where
 *      it can be seen without changing Lumi; the storages behind them would miss the faults of the permission checks.
 *      Lumi also deletes the uploads a save of an existing activity copied. A form that stays open goes on naming them,
 *      and so does a piece copied from it, also in another activity, so the next save would find nothing and empty the
 *      reference. A save therefore leaves them to the clean-up job (./jobs/TemporaryFileCleanupJob.ts, D-233). Nor does
 *      a save delete a stored file: the write of the parameters marks it (./storage/fileMarks.ts).
 * Spec: H5P-004, H5P-006, PROD-003, PROD-013, SEC-005, NFR-006
 * Invariants:
 *   - Outside `saveAsWhole` each wrapped method does exactly what Lumi's does.
 *   - An existing activity's parameters are written once, last, and only when no fault was met and the save still holds
 *     the activity (./saveLease.ts).
 *   - A save deletes no upload and no stored file, whoever's form names it next: each goes when its time is over.
 *   - After a fault a new activity is removed whole. Only when that is not possible, because the storage or the database
 *     stopped answering in the middle of the save, does a draft stay that can name files which are not there; its author
 *     can delete it (./storage/newActivityRemoval.ts).
 *   - After a fault the files this save copied are removed from an existing activity, except:
 *     - when the last step failed and the database may have stored the write: the stored version would then name the
 *       files. A refusal of ours, an error before the storage was asked to write, and an error before the commit
 *       (./storage/contentUpdate.ts) are no such case;
 *     - one stored again under the name of a removed file: that file and its mark were there before;
 *     - when the activity may be another save's by now: a second save of the same form names the same files.
 *   - A file that is not there when the save looks for it or opens it is no fault: trying again would not bring it back,
 *     and Lumi saves without it. The author is told which piece it was (./lostFiles.ts).
 *   - The first fault is the one answered: a refusal of ours as it is, anything else as ./SaveNotStoredError.ts. An error
 *     that Lumi raises without a remembered fault passes unchanged.
 *   - A save runs in its own async context, so two saves at once never see each other's faults.
 * Collaborators: ./H5pEditorFactory.ts (`useWholeSaves`), ./editorSaveSteps.ts (`saveAsWhole`), ./saveLease.ts,
 *   ./SaveNotStoredError.ts, ./storage/contentCreations.ts, ./storage/newActivityRemoval.ts (removes a new activity),
 *   ./storage/contentUpdate.ts (what a failed write has stored).
 * Tests: apps/server/test/h5p/wholeSave.test.ts, apps/server/test/h5p/wholeSaveFileFacts.test.ts,
 *   apps/server/test/h5p/wholeSaveUploads.test.ts, apps/server/test/http/uploadSharedByActivities.int.test.ts,
 *   apps/server/test/h5p/upstream/lumiSaveCalls.test.ts, apps/server/test/http/saveStorageFaults.int.test.ts,
 *   apps/server/test/http/saveStorageFaultsPaste.int.test.ts, apps/server/test/http/saveLastWrite.int.test.ts,
 *   apps/server/test/http/saveWaitsForDatabase.int.test.ts, apps/server/test/http/saveLostAnswer.int.test.ts,
 *   apps/server/test/http/saveWhileLearnersAnswer.int.test.ts, apps/server/test/http/largeFileSaves.int.test.ts,
 *   apps/server/test/content/saveLeaseWhileCopying.int.test.ts,
 *   apps/server/test/h5p/editorFailedSave.browser.int.test.ts,
 *   apps/server/test/learningDesign/collaboration/ContentDuplicatorFailures.int.test.ts
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { H5pError, type H5PEditor } from '@lumieducation/h5p-server';
import { HttpError } from '../http/HttpError.js';
import { SaveNotStoredError } from './SaveNotStoredError.js';
import { confirmSaveLease } from './saveLease.js';
import { noteContentCreated, trackContentCreations } from './storage/contentCreations.js';
import { storedNothing } from './storage/contentUpdate.js';
import { isNotFound } from './storage/s3Objects.js';

type Step = () => Promise<unknown>;

/** What a running save has held back and met so far. */
interface RunningSave {
  /** Writes the parameters of the existing activity; the last one Lumi asked for. */
  write?: Step;
  fault?: { readonly error: unknown };
  /** Whether the storage was asked to write the parameters. */
  sent: boolean;
  /** Each removes one file this save copied. */
  readonly copied: Step[];
}

const running = new AsyncLocalStorage<RunningSave>();

/** A refusal of ours: the author can do something about it, and nothing failed. */
const isRefusal = (error: unknown): boolean =>
  (error instanceof H5pError && error.httpStatusCode < 500) ||
  (error instanceof HttpError && error.status < 500);

const isGone = (error: unknown): boolean =>
  isNotFound(error) || (error instanceof H5pError && error.httpStatusCode === 404);

/** Passes a call on; inside a save, its first error that is a fault is remembered, and every error is thrown on. */
const watched =
  <A extends unknown[], R>(call: (...args: A) => Promise<R>, isNoFault = (_error: unknown) => false) =>
  async (...args: A): Promise<R> => {
    try {
      return await call(...args);
    } catch (error) {
      const save = running.getStore();
      if (save && !isNoFault(error)) save.fault ??= { error };
      throw error;
    }
  };

/** Passes the deletion of a file on; a save deletes none, because an open form may name it again (D-233). */
const notInASave =
  <A extends unknown[]>(remove: (...args: A) => Promise<void>) =>
  async (...args: A): Promise<void> => {
    if (!running.getStore()) await remove(...args);
  };

/**
 * Prepares an editor for `saveAsWhole`: wraps the methods of its two managers that a save uses.
 * @param editor - The editor, right after construction; its managers keep the wrapped methods.
 * @spec H5P-004, H5P-006
 */
export function useWholeSaves(
  editor: Pick<H5PEditor, 'contentManager' | 'temporaryFileManager' | 'contentStorage'>,
): void {
  const { contentManager: content, temporaryFileManager: uploads, contentStorage } = editor;
  // UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/ContentStorer.ts
  // (addOrUpdateContent, copyFilesFromTemporaryStorage, copyFilesFromPasteSource). This module can be removed when a
  // pinned release copies the files before it writes the parameters and passes a failed copy on.
  const write = content.createOrUpdateContent.bind(content);
  content.createOrUpdateContent = async (metadata, params, user, contentId) => {
    const save = running.getStore();
    if (!save || contentId === undefined) return write(metadata, params, user, contentId);
    save.write = () => write(metadata, params, user, contentId);
    return contentId;
  };
  const store = contentStorage.addContent.bind(contentStorage);
  contentStorage.addContent = (...args) => {
    // WHY: Lumi asks for the person's rights first; when that look-up fails, the database was never asked to write.
    const save = running.getStore();
    if (save) save.sent = true;
    return store(...args);
  };
  const add = watched(content.addContentFile.bind(content));
  content.addContentFile = (contentId, filename, stream, user) => {
    // WHY: noted before the copy, because the database may have stored the file's row although its answer was lost.
    running.getStore()?.copied.push(() => contentStorage.deleteFile(contentId, filename, user));
    return add(contentId, filename, stream, user);
  };
  content.contentFileExists = watched(content.contentFileExists.bind(content));
  // WHY: Lumi asks this in two places. When the stored version holds a piece without a content type, an error ends the
  // save. For a file pasted inside its own activity, which keeps its name, an error only empties the reference.
  content.getContentFileStats = watched(content.getContentFileStats.bind(content), isGone);
  content.getContentFileStream = watched(content.getContentFileStream.bind(content), isGone);
  content.deleteContentFile = notInASave(content.deleteContentFile.bind(content));
  uploads.fileExists = watched(uploads.fileExists.bind(uploads));
  uploads.getFileStream = watched(uploads.getFileStream.bind(uploads), isGone);
  uploads.deleteFile = notInASave(uploads.deleteFile.bind(uploads));
}

/** Removes the files a save copied to an existing activity, for as long as the activity is still this save's. */
async function removeCopied(copied: readonly Step[]): Promise<void> {
  for (const remove of copied) {
    // SECURITY: another holder may have stored a version that names these files (D-179).
    const stillHeld = await confirmSaveLease().then(
      () => true,
      () => false,
    );
    if (!stillHeld) return;
    // WHY: a file that cannot be removed goes with the activity; it must not hide what stopped the save.
    await remove().catch(() => undefined);
  }
}

/**
 * Runs Lumi's save so that it stores the activity with all its files, or changes nothing.
 * @param removeNewActivity - Removes an activity this save created, with what it has of files.
 * @param lumiSave - Lumi's save on an editor prepared with `useWholeSaves`.
 * @param lastCheck - Rejects when an existing activity may not be written after all; asked when its files are in place.
 * @returns What `lumiSave` returned, once the activity is stored.
 * @throws A refusal of ours that a file met; SaveNotStoredError for any other fault of a file; HttpError 409
 *   `hvl:content-changed` when the activity is no longer this save's; what `lastCheck`, Lumi or the last write raised.
 * @example
 * const { id } = await saveAsWhole(removeNewActivity, () => super.saveOrUpdateContentReturnMetaData(…));
 * @spec H5P-004, H5P-006
 */
export async function saveAsWhole<T>(
  removeNewActivity: (contentId: string) => Promise<void>,
  lumiSave: () => Promise<T>,
  lastCheck?: () => Promise<void>,
): Promise<T> {
  const save: RunningSave = { copied: [], sent: false };
  const created: string[] = [];
  let result: T;
  try {
    result = await running.run(save, () => trackContentCreations(created, lumiSave));
    if (save.fault) throw save.fault.error;
    if (save.write) {
      await lastCheck?.();
      await confirmSaveLease();
      await running.run(save, save.write);
    }
  } catch (raised) {
    const mayBeStored = save.sent && !isRefusal(raised) && !storedNothing(raised);
    // WHY: an outer operation (a duplicate) removes only what this save could not remove itself.
    for (const id of created) await removeNewActivity(id).catch(() => noteContentCreated(id));
    if (created.length === 0 && !mayBeStored) await removeCopied(save.copied);
    if (!save.fault || isRefusal(save.fault.error)) throw save.fault?.error ?? raised;
    throw new SaveNotStoredError(save.fault.error);
  }
  // WHY: the activity is stored now; an outer operation that fails later still has to remove it (D-092).
  created.forEach(noteContentCreated);
  return result;
}
