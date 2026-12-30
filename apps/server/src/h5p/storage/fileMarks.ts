/**
 * fileMarks — sets and takes away the marks of an activity's files when its parameters are written: a file they do not
 * name is marked as removed, and a marked file they name is the activity's again.
 *
 * Why: the new parameters alone say which files the activity uses. Marking by them, and not by what the version before
 *      named, also reaches the files of a content type the author has changed away from, and a file left by a write that
 *      the database did not answer.
 * Spec: H5P-004, H5P-006, SEC-005
 * Invariants:
 *   - Runs in the transaction that writes the parameters (./contentUpdate.ts): earlier, a failed save would have changed
 *     something; later, a server that stops in between would leave a stored version that names a file to be deleted.
 *   - A named file is the activity's again whatever its age, also when 24 hours have passed and it is still there. Only
 *     one whose deletion has begun stays marked (./removedFiles.ts).
 *   - A file that is marked already keeps its time.
 *   - Files that come back count again: past the limit for one activity's files the whole write is refused (D-139).
 * Collaborators: ./contentUpdate.ts (the caller), ./filesNamedIn.ts, ./removedFiles.ts, ../activityFileBudget.ts.
 * Tests: apps/server/test/http/removedFileKept.int.test.ts, apps/server/test/http/removedFileFailedSave.int.test.ts,
 *   apps/server/test/h5p/storage/removedFileLimit.int.test.ts
 */
import type { Prisma } from '../../generated/prisma/client.js';
import {
  ACTIVITY_FILE_LIMITS,
  activityFilesOverLimit,
  type ActivityFileLimits,
} from '../activityFileBudget.js';
import { filesNamedIn } from './filesNamedIn.js';
import { isBeingDeleted } from './removedFiles.js';

/**
 * Marks the files that the parameters do not name, and takes the mark from those they name.
 * @param tx - The transaction that writes the parameters.
 * @param contentId - The activity; the caller's save holds it.
 * @param params - The new parameters.
 * @param limits - The limits; D-139's outside tests.
 * @throws H5pError 413 `hvl:activity-files-over-limit` when files that come back take the activity past its limit.
 * @spec H5P-006
 */
export async function markFiles(
  tx: Pick<Prisma.TransactionClient, 'h5PContentFile'>,
  contentId: string,
  params: unknown,
  limits: ActivityFileLimits = ACTIVITY_FILE_LIMITS,
): Promise<void> {
  const isNamed = filesNamedIn(params);
  const files = await tx.h5PContentFile.findMany({
    where: { contentId },
    select: { id: true, filename: true, size: true, removedAt: true },
  });
  const mark = async (changed: typeof files, removedAt: Date | null): Promise<void> => {
    if (changed.length === 0) return;
    const ids = changed.map(({ id }) => id);
    await tx.h5PContentFile.updateMany({ where: { id: { in: ids } }, data: { removedAt } });
  };
  const used = files.filter((file) => isNamed(file.filename) && !isBeingDeleted(file));
  const back = used.filter(({ removedAt }) => removedAt !== null);
  const bytes = used.reduce((sum, { size }) => sum + size, 0);
  if (back.length > 0 && (used.length > limits.files || bytes > limits.bytes))
    throw activityFilesOverLimit(limits);
  await mark(back, null);
  await mark(
    files.filter(({ filename, removedAt }) => removedAt === null && !isNamed(filename)),
    new Date(),
  );
}
