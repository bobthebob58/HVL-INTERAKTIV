/**
 * contentUpdate — writes an editor save onto an activity row that exists, and only onto one that exists.
 *
 * Why: a save names its activity by ID. When the row was deleted in the meantime, the save must answer "not found".
 *      Creating the row again would give the activity a new owner: whoever saved last. So the owner is set once,
 *      when PrismaContentStorage creates the activity, and no later write touches it (H5P-006).
 * Spec: H5P-004, H5P-006
 * Invariants:
 *   - Never creates a row and never writes `ownerUserId`.
 *   - A save that claimed a learner-state reset (./learnerStateResetWrite.ts) raises `version` and deletes the
 *     activity's state rows in the same transaction as its parameters, or changes nothing (D-093).
 *   - A save that claimed a version raise only (./contentVersionRaiseWrite.ts: its answer key changed) raises
 *     `version` in the same statement as its parameters and deletes no state row (D-137).
 *   - An editor save comes here once, after its files are in place (../wholeSave.ts, D-230).
 * Collaborators: ./PrismaContentStorage.ts, ./learnerStateResetWrite.ts, ./contentVersionRaiseWrite.ts,
 *   ../../infra/prismaClient.ts.
 * Tests: apps/server/test/h5p/contentStorage.int.test.ts, apps/server/test/content/deleteRace.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/answerKeyVersions.int.test.ts
 */
import type { Prisma } from '../../generated/prisma/client.js';
import type { Database } from '../../infra/prismaClient.js';
import { claimContentVersionRaise } from './contentVersionRaiseWrite.js';
import { claimLearnerStateReset } from './learnerStateResetWrite.js';

/** What an editor save replaces on an activity: main library, title, parameters and metadata. */
export type StoredContentUpdate = Pick<
  Prisma.H5PContentUpdateManyMutationInput,
  'mainLibrary' | 'title' | 'params' | 'metadata'
>;

/**
 * Updates an existing activity with what a save stores.
 * @param db - Database client.
 * @param contentId - The activity's ID (a UUID, in any letter case).
 * @param data - The new main library, title, parameters and metadata.
 * @returns False when no activity has this ID; nothing was written then.
 * @example
 * if (!(await updateStoredContent(db, contentId, data))) throw notFound(contentId);
 */
export async function updateStoredContent(
  db: Database,
  contentId: string,
  data: StoredContentUpdate,
): Promise<boolean> {
  const reset = claimLearnerStateReset(contentId);
  // WHY: a changed answer key starts a new version too, with the state kept (D-137).
  const newVersion = reset || claimContentVersionRaise(contentId);
  // SECURITY: `updateMany`, never an upsert: a save that meets a deleted activity must not bring it back.
  const write = db.h5PContent.updateMany({
    where: { id: contentId },
    // WHY: the version raise is part of the row update, so its lock comes first, as a state write expects (D-093).
    data: newVersion ? { ...data, version: { increment: 1 } } : data,
  });
  if (!reset) return (await write).count > 0;
  // WHY: a structural save's reset commits with its parameters or not at all, so new parameters never sit
  // beside old learner state (D-093).
  const [updated] = await db.$transaction([write, db.h5PUserData.deleteMany({ where: { contentId } })]);
  return updated.count > 0;
}
