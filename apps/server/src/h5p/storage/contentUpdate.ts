/**
 * contentUpdate — writes an editor save onto an activity row that exists, and only onto one that exists.
 *
 * Why: a save names its activity by ID. When the row was deleted in the meantime, the save must answer "not found".
 *      Creating the row again would give the activity a new owner: whoever saved last. So the owner is set once,
 *      when PrismaContentStorage creates the activity, and no later write touches it (H5P-006).
 * Spec: H5P-004, H5P-006
 * Invariants:
 *   - Never creates a row and never writes `ownerUserId`.
 *   - The marks of the activity's files change in the same transaction as its parameters (./fileMarks.ts), so the
 *     stored version never names a file that waits to be deleted.
 *   - A save that claimed a learner-state reset (./learnerStateResetWrite.ts) raises `version` and deletes the
 *     activity's state rows in that transaction too, or changes nothing (D-093).
 *   - A save that claimed a version raise only (./contentVersionRaiseWrite.ts: its answer key changed) raises
 *     `version` in the same statement as its parameters and deletes no state row (D-137).
 *   - A database that is slow for a moment does not cost the author the save: it waits (`WRITE_LIMITS`).
 *   - A write that ends in an error before its transaction was to be committed has stored nothing, whatever the error
 *     says, and `storedNothing` tells so. An error of the commit itself leaves open what the database did.
 *   - An editor save comes here once, after its files are in place (../wholeSave.ts, D-230).
 * Collaborators: ./PrismaContentStorage.ts, ./fileMarks.ts, ./learnerStateResetWrite.ts,
 *   ./contentVersionRaiseWrite.ts, ../wholeSave.ts (asks `storedNothing`), ../../infra/prismaClient.ts.
 * Tests: apps/server/test/h5p/contentStorage.int.test.ts, apps/server/test/content/deleteRace.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/answerKeyVersions.int.test.ts,
 *   apps/server/test/http/removedFileKept.int.test.ts, apps/server/test/http/removedFileFailedSave.int.test.ts,
 *   apps/server/test/http/saveWaitsForDatabase.int.test.ts, apps/server/test/http/saveLostAnswer.int.test.ts
 */
import type { Prisma } from '../../generated/prisma/client.js';
import type { Database } from '../../infra/prismaClient.js';
import type { ActivityFileLimits } from '../activityFileBudget.js';
import { claimContentVersionRaise } from './contentVersionRaiseWrite.js';
import { markFiles } from './fileMarks.js';
import { claimLearnerStateReset } from './learnerStateResetWrite.js';

/** What an editor save replaces on an activity: main library, title, parameters and metadata. */
export type StoredContentUpdate = Pick<
  Prisma.H5PContentUpdateManyMutationInput,
  'mainLibrary' | 'title' | 'params' | 'metadata'
>;

/**
 * How long the write waits for a free connection, and after how long from its start it is given up, a wait for the
 * activity's row included: 30 seconds each, as long as a save waits for the activity's write lock. WHY: Prisma's own
 * limits, 2 and 5 seconds, would end a save that only had to wait for a moment, for example while a learner's progress is
 * being stored. The second limit does not stop a statement that is waiting: when something holds the row for longer, the
 * author's error comes when the row is free.
 */
const WRITE_LIMITS = { maxWait: 30_000, timeout: 30_000 };

const nothingStored = new WeakSet<object>();

/**
 * Tells whether an error of `updateStoredContent` came before the transaction was to be committed, so that nothing of it
 * is stored.
 * @param error - What a save met.
 * @returns False also when it is not known.
 */
export const storedNothing = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && nothingStored.has(error);

/**
 * Updates an existing activity with what a save stores.
 * @param db - Database client.
 * @param contentId - The activity's ID (a UUID, in any letter case).
 * @param data - The new main library, title, parameters and metadata.
 * @param fileLimits - The limit for one activity's files; D-139's when left out.
 * @returns False when no activity has this ID; nothing was written then.
 * @throws H5pError 413 `hvl:activity-files-over-limit` as `markFiles` (./fileMarks.ts); nothing was written then.
 * @example
 * if (!(await updateStoredContent(db, contentId, data))) throw notFound(contentId);
 */
export async function updateStoredContent(
  db: Database,
  contentId: string,
  data: StoredContentUpdate,
  fileLimits?: ActivityFileLimits,
): Promise<boolean> {
  const reset = claimLearnerStateReset(contentId);
  // WHY: a changed answer key starts a new version too, with the state kept (D-137).
  const newVersion = reset || claimContentVersionRaise(contentId);
  let atCommit = false;
  const write = async (tx: Prisma.TransactionClient): Promise<boolean> => {
    // SECURITY: `updateMany`, never an upsert: a save that meets a deleted activity must not bring it back.
    const { count } = await tx.h5PContent.updateMany({
      where: { id: contentId },
      // WHY: the version raise is part of the row update, so its lock comes first, as a state write expects (D-093).
      data: newVersion ? { ...data, version: { increment: 1 } } : data,
    });
    if (count === 0) return false;
    // WHY: a structural save's reset commits with its parameters or not at all, so new parameters never sit
    // beside old learner state (D-093).
    if (reset) await tx.h5PUserData.deleteMany({ where: { contentId } });
    await markFiles(tx, contentId, data.params, fileLimits);
    atCommit = true;
    return true;
  };
  try {
    return await db.$transaction(write, WRITE_LIMITS);
  } catch (error) {
    // WHY: Prisma sends the commit only when `write` has returned. Until then an error means that no connection was free,
    // or that the transaction ends without a commit.
    if (!atCommit && typeof error === 'object' && error !== null) nothingStored.add(error);
    throw error;
  }
}
