/**
 * removedFiles — an activity with a picture that a save has removed, some time ago, and the server's clean-up of it.
 *
 * Why: a removed file is kept for a day, so the tests set its time back instead of waiting.
 * Spec: H5P-004, H5P-006
 * Invariants: the clean-up runs with the server's own write lock, storage and deletion; only its log is caught, and it
 *   sees the bench's own activities alone.
 * Collaborators: ./saveFaultBench.ts, ./shownPictures.ts, ../../src/h5p/jobs/RemovedFileCleanupJob.ts,
 *   ../../src/h5p/storage/removedFileDeletion.ts.
 * Tests: used by apps/server/test/http/removedFile*.int.test.ts, apps/server/test/http/saveWaitsForDatabase.int.test.ts,
 *   apps/server/test/h5p/storage/removedFile*.int.test.ts, apps/server/test/h5p/jobs/removedFileCleanup*.int.test.ts and
 *   apps/server/test/learningDesign/collaboration/copyOfRemovedFile.int.test.ts
 */
import { vi } from 'vitest';
import { RedisContentWriteLock } from '../../src/content/ContentWriteLock.js';
import { ACTIVITY_FILE_LIMITS, type ActivityFileLimits } from '../../src/h5p/activityFileBudget.js';
import {
  cleanUpRemovedFiles,
  type RemovedFileCleanupDeps as CleanUpDeps,
} from '../../src/h5p/jobs/RemovedFileCleanupJob.js';
import { PrismaContentStorage } from '../../src/h5p/storage/PrismaContentStorage.js';
import { removedFileDeletion, type DeleteRemovedFiles } from '../../src/h5p/storage/removedFileDeletion.js';
import type { SaveFaultBench } from './saveFaultBench.js';
import { savedWithPicture, WITHOUT_PICTURE, type PictureActivity } from './shownPictures.js';

/** One hour in milliseconds. */
export const HOUR = 60 * 60 * 1000;

/** The rows of an activity's files, the removed ones too, sorted by name. */
export const fileRowsOf = ({ tb }: SaveFaultBench, id: string) =>
  tb.db.h5PContentFile.findMany({ where: { contentId: id }, orderBy: { filename: 'asc' } });

/** The keys of the objects stored for an activity, sorted. */
export const objectKeysOf = async (bench: SaveFaultBench, id: string): Promise<string[]> =>
  ((await bench.everythingOf(id)).objects as { whole: { key: string }[] }).whole.map(({ key }) => key).sort();

/**
 * Saves an activity with a picture, and saves it again without.
 * @param bench - The save routes.
 * @param ago - How long ago the picture was removed, in milliseconds.
 * @returns The activity, which has no picture, and the picture's name.
 */
export async function withRemovedPicture(bench: SaveFaultBench, ago = 0): Promise<PictureActivity> {
  const activity = await savedWithPicture(bench);
  const { status } = await bench.save(WITHOUT_PICTURE, activity.id);
  if (status !== 200) throw new Error(`the picture was not removed: ${String(status)}`);
  if (ago > 0)
    await bench.tb.db.h5PContentFile.updateMany({
      where: { contentId: activity.id },
      data: { removedAt: new Date(Date.now() - ago) },
    });
  return activity;
}

/**
 * The deletion the server uses, on the bench's database and storage.
 * @param bench - The save routes.
 * @param limits - How much of removed files one activity keeps.
 * @returns The deletion for one activity.
 */
export function deletionOf(
  { tb }: SaveFaultBench,
  limits: ActivityFileLimits = ACTIVITY_FILE_LIMITS,
): DeleteRemovedFiles {
  const { contentStorage } = tb.runtime.editor;
  if (!(contentStorage instanceof PrismaContentStorage)) throw new Error('not the content storage');
  // WHY: the store is private to the content storage; the deletion must reach the same bucket.
  return removedFileDeletion(tb.db, contentStorage['files'], limits);
}

/**
 * Lets the saves keep fewer removed files than one activity may have in use, so that few saves pass the limit.
 * @param bench - The save routes; the limit holds until the bench is closed.
 * @param limits - How much of removed files one activity keeps.
 */
export function keepAtMost(bench: SaveFaultBench, limits: ActivityFileLimits): void {
  // WHY: the policy is private to the editor; the deletion put in its place is the server's own, with another limit.
  Object.assign(bench.tb.runtime.editor['policy'], { deleteRemovedFiles: deletionOf(bench, limits) });
}

/**
 * The database as the clean-up sees it, with the bench's own activities only.
 * @param bench - The save routes.
 * @returns What the clean-up needs of the database.
 */
export const ownFilesOnly = ({ tb, owner }: SaveFaultBench): CleanUpDeps['db'] => {
  const { h5PContentFile } = tb.db;
  // WHY: the test files share one database and each has its own bucket; another file's rows must not lose their bytes.
  const groupBy = (args: { where: object }) =>
    h5PContentFile.groupBy({
      ...args,
      // WHY: beside the clean-up's own conditions, never in place of one, so that a test sees each of them.
      where: { AND: [args.where, { content: { ownerUserId: owner.actor.accountId } }] },
    } as never);
  return { h5PContentFile: { groupBy } } as unknown as CleanUpDeps['db'];
};

/**
 * Runs the hourly clean-up once.
 * @param bench - The save routes.
 * @param changes - Replaces the lock, the deletion or the logger.
 * @returns What the clean-up counted.
 */
export const runCleanUp = (
  bench: SaveFaultBench,
  changes: Partial<CleanUpDeps> = {},
): ReturnType<typeof cleanUpRemovedFiles> =>
  cleanUpRemovedFiles(
    {
      db: ownFilesOnly(bench),
      writeLock: new RedisContentWriteLock(bench.redis),
      deleteRemovedFiles: deletionOf(bench),
      logger: { error: vi.fn() },
      ...changes,
    },
    new Date(),
  );
