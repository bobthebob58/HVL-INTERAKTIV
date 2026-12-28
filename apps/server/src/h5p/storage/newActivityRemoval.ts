/**
 * newActivityRemoval — removes an activity whose first save failed, also while the file storage does not answer.
 *
 * Why: Lumi creates a new activity's row before it copies the files, so a save that then fails has to remove it (D-230).
 *      The storage's own delete removes the files first, so it cannot remove anything when the file storage is the part
 *      that failed; the author would find a draft that names files which do not exist, and one more for each try.
 * Spec: H5P-004, H5P-006
 * Invariants:
 *   - The storage's delete is tried first: it removes the files, the row and all that hangs on it.
 *   - When it fails, the row alone is removed, and only when no file belongs to it, so no file loses the activity it goes
 *     with. The look and the removal are one statement, so nothing comes between them.
 *   - When that is not possible either, the storage's error is thrown; the draft stays, and its author can delete it.
 * Collaborators: ./PrismaContentStorage.ts (`deleteContent`), ../h5pStorage.ts (builds it), ../wholeSave.ts (calls it),
 *   ../../infra/prismaClient.ts.
 * Tests: apps/server/test/h5p/storage/newActivityRemoval.int.test.ts, apps/server/test/http/saveStorageFaults.int.test.ts
 */
import type { IContentStorage } from '@lumieducation/h5p-server';
import type { Database } from '../../infra/prismaClient.js';

/**
 * Builds the removal of a new activity.
 * @param contentStorage - The storage the activity was saved in.
 * @param db - The database that storage keeps its rows in.
 * @returns A function that removes the activity with this ID, or rejects with what stopped it.
 * @spec H5P-006
 */
export function newActivityRemoval(
  contentStorage: Pick<IContentStorage, 'deleteContent'>,
  db: Database,
): (contentId: string) => Promise<void> {
  return async (contentId) => {
    try {
      await contentStorage.deleteContent(contentId);
    } catch (error) {
      const rowAlone = db.h5PContent.deleteMany({ where: { id: contentId, files: { none: {} } } });
      const { count } = await rowAlone.catch(() => ({ count: 0 }));
      if (count === 0) throw error;
    }
  };
}
