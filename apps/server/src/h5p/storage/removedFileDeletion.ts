/**
 * removedFileDeletion — deletes removed files of one activity: those whose time is over, and the oldest ones when the
 * activity has more of them than one activity may have in use.
 *
 * Why: a removed file is kept for a while (./removedFiles.ts). Each save of a form that names another activity's file
 *      stores a new copy and removes the last one, so without a limit an activity could gather any amount.
 * Spec: H5P-004, SEC-005
 * Invariants:
 *   - The caller holds the activity's write lock; `confirm` asks once more, just before the first change.
 *   - A file the stored parameters name is never deleted, whatever its age and however many there are: its mark is taken
 *     away. Only a server that does not know the marks leaves a mark on such a file.
 *   - A file is out of every save's sight before its bytes go, and its row goes last: a deletion that stops halfway
 *     leaves a row that nobody sees, and the next run finishes it.
 * Collaborators: ./filesNamedIn.ts, ./removedFiles.ts, ./S3ContentFileStore.ts, ../h5pStorage.ts (hands it to the save
 *   and to ../jobs/RemovedFileCleanupJob.ts).
 * Tests: apps/server/test/h5p/jobs/removedFileCleanup.int.test.ts,
 *   apps/server/test/h5p/storage/removedFileLimit.int.test.ts
 */
import type { Database } from '../../infra/prismaClient.js';
import { ACTIVITY_FILE_LIMITS, type ActivityFileLimits } from '../activityFileBudget.js';
import { filesNamedIn } from './filesNamedIn.js';
import { DELETION_BEGUN, deletableUntil, isBeingDeleted } from './removedFiles.js';
import type { S3ContentFileStore } from './S3ContentFileStore.js';

/** Deletes removed files of one activity, whose write lock the caller holds; `confirm` rejects when it no longer does. */
export type DeleteRemovedFiles = (
  contentId: string,
  now: Date,
  confirm: () => Promise<void>,
) => Promise<{ readonly deleted: number; readonly kept: number }>;

/**
 * Prepares the deletion.
 * @param db - Database client.
 * @param store - The store with the files' bytes.
 * @param limits - How much of removed files one activity keeps; D-139's limits outside tests.
 * @returns The deletion; it answers how many files it deleted, and how many the activity names and therefore has again.
 * @spec H5P-004, SEC-005
 */
export function removedFileDeletion(
  db: Pick<Database, 'h5PContent' | 'h5PContentFile'>,
  store: Pick<S3ContentFileStore, 'deleteKeys'>,
  limits: ActivityFileLimits = ACTIVITY_FILE_LIMITS,
): DeleteRemovedFiles {
  return async (contentId, now, confirm) => {
    const removed = await db.h5PContentFile.findMany({
      where: { contentId, removedAt: { not: null } },
      orderBy: [{ removedAt: 'desc' }, { id: 'desc' }],
    });
    const until = deletableUntil(now);
    let bytes = 0;
    const leaving = removed.filter(({ size, removedAt }, newer) => {
      bytes += size;
      return newer >= limits.files || bytes > limits.bytes || (removedAt !== null && removedAt <= until);
    });
    if (leaving.length === 0) return { deleted: 0, kept: 0 };
    const activity = await db.h5PContent.findUnique({ where: { id: contentId }, select: { params: true } });
    const isNamed = filesNamedIn(activity?.params);
    const kept = leaving.filter((file) => isNamed(file.filename) && !isBeingDeleted(file));
    const gone = leaving.filter((file) => !kept.includes(file));
    const mark = (files: typeof leaving, removedAt: Date | null) =>
      db.h5PContentFile.updateMany({ where: { id: { in: files.map(({ id }) => id) } }, data: { removedAt } });
    await confirm();
    await mark(kept, null);
    await mark(gone, DELETION_BEGUN);
    await store.deleteKeys(
      contentId,
      gone.map(({ s3Key }) => s3Key),
    );
    await db.h5PContentFile.deleteMany({ where: { id: { in: gone.map(({ id }) => id) } } });
    return { deleted: gone.length, kept: kept.length };
  };
}
