/**
 * removedFiles — the rule for a stored file that a save removed from its activity: for how long it can be used, when it
 * may be deleted, and who sees it.
 *
 * Why: a form that is open, or a piece copied from one, may still name a file that another save has removed. So a save
 *      marks the file with the time (`H5PContentFile.removedAt`, ./fileMarks.ts), and it is deleted later
 *      (./removedFileDeletion.ts).
 * Spec: H5P-004, H5P-006, SEC-004
 * Invariants:
 *   - SECURITY: a marked file is not there: not for learners, the package download, a listing or a count. Only work
 *     inside `withRemovedFiles` sees it, so a new way to a file is closed until it asks.
 *   - Nobody sees a marked file later than `REMOVED_FILE_KEEP_MS` after its removal, and it is deleted no earlier than
 *     `REMOVED_FILE_GRACE_MS` after that, so a copy to another activity that has begun can end first.
 *   - A file whose deletion has begun is seen by nobody, because its bytes may be gone. Only a new upload under its name
 *     makes it a file again.
 * Collaborators: ./storedFileRows.ts, ./fileMarks.ts, ./removedFileDeletion.ts, ../editorSaveSteps.ts,
 *   ../../http/filesOriginRouter.ts, ../../learningDesign/collaboration/ContentDuplicator.ts.
 * Tests: apps/server/test/h5p/storage/removedFileVisibility.int.test.ts,
 *   apps/server/test/h5p/jobs/removedFileCleanup.int.test.ts
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import type { Prisma } from '../../generated/prisma/client.js';

const HOUR = 60 * 60 * 1000;

/**
 * How long a removed file can be used: 24 hours. WHY: a form opened from Canvas can save for 24 hours after its launch
 * and one opened in the portal for 12, so no form that was open at the removal can save later.
 */
export const REMOVED_FILE_KEEP_MS = 24 * HOUR;
/** From the last moment a removed file is seen to the first moment it may be deleted; a save takes ten minutes at most. */
export const REMOVED_FILE_GRACE_MS = HOUR;

/** The time of removal a file gets just before its bytes are deleted. */
export const DELETION_BEGUN = new Date(0);

/**
 * Tells whether a file's bytes may already be gone.
 * @param file - The file's row.
 * @param file.removedAt - Its time of removal.
 * @returns True when its deletion has begun.
 */
export const isBeingDeleted = ({ removedAt }: { readonly removedAt: Date | null }): boolean =>
  removedAt?.getTime() === DELETION_BEGUN.getTime();

/**
 * The first moment a removed file may be too young to delete.
 * @param now - The present moment.
 * @returns A file removed at this moment or earlier may be deleted.
 */
export const deletableUntil = (now: Date): Date =>
  new Date(now.getTime() - REMOVED_FILE_KEEP_MS - REMOVED_FILE_GRACE_MS);

const asked = new AsyncLocalStorage<true>();

/**
 * Runs work that also sees the files its activities removed in the last 24 hours.
 * @param work - The work; whether the person may read or edit the activity is decided elsewhere.
 * @returns What `work` returns.
 * @spec H5P-006
 */
export const withRemovedFiles = <T>(work: () => Promise<T>): Promise<T> => asked.run(true, work);

/**
 * The files the running work may see.
 * @returns A condition on `H5PContentFile` rows.
 */
export const visibleFiles = (): Pick<Prisma.H5PContentFileWhereInput, 'removedAt' | 'OR'> =>
  asked.getStore()
    ? { OR: [{ removedAt: null }, { removedAt: { gt: new Date(Date.now() - REMOVED_FILE_KEEP_MS) } }] }
    : { removedAt: null };
