/**
 * RemovedFileCleanupJob — deletes the files that saves removed from their activities, once their time is over: ten
 * minutes after the start and then every hour, on one server node.
 *
 * Why: a save only marks a file it removes, because an open form may name it again (../storage/removedFiles.ts).
 * Spec: H5P-004
 * Invariants:
 *   - Each activity's files are read and deleted under its write lock (../storage/removedFileDeletion.ts), so no save,
 *     publish or removal of the activity runs meanwhile.
 *   - An activity that fails, or stays busy for longer than the lock waits, does not stop the others; it is counted and
 *     tried again at the next run. Being busy is ordinary use and no error.
 *   - A run writes one error line for each kind of failure, with the first activity it met: when a service does not
 *     answer, every activity fails in the same way.
 *   - When the server stops, the run ends after the activity it is at, and writes no error line about that one, whose
 *     clients may be closed already. What is left waits for the next run.
 *   - Archived activities are included: their removed files are not shown again by a restore.
 * Collaborators: ../../jobs/LeasedIntervalJob.ts, ../../content/ContentWriteLock.ts,
 *   ../storage/removedFileDeletion.ts, ../createH5pRuntime.ts (builds it), ../../server/main.ts (starts it).
 * Tests: apps/server/test/h5p/jobs/removedFileCleanup.int.test.ts,
 *   apps/server/test/h5p/jobs/removedFileCleanupRun.int.test.ts
 */
import type { Logger } from 'pino';
import { isAuthError } from '../../http/authErrors.js';
import { RedisContentWriteLock, type ContentWriteLock } from '../../content/ContentWriteLock.js';
import type { Database } from '../../infra/prismaClient.js';
import type { Redis } from '../../infra/redisClient.js';
import { LeasedIntervalJob } from '../../jobs/LeasedIntervalJob.js';
import type { DeleteRemovedFiles } from '../storage/removedFileDeletion.js';
import { deletableUntil } from '../storage/removedFiles.js';

const JOB_NAME = 'removed-file-cleanup';
/** The Redis key of the job's lease. */
export const REMOVED_FILE_LEASE_KEY = 'hvli:h5p:removed-file-cleanup';
/** Time between runs: one hour. */
export const REMOVED_FILE_INTERVAL_MS = 60 * 60 * 1000;
/** Time from the start of the server to the first run: ten minutes. */
export const REMOVED_FILE_FIRST_RUN_MS = 10 * 60 * 1000;

/** What the clean-up works with. */
export interface RemovedFileCleanupDeps {
  readonly db: Pick<Database, 'h5PContentFile'>;
  readonly writeLock: ContentWriteLock;
  readonly deleteRemovedFiles: DeleteRemovedFiles;
  readonly logger: Pick<Logger, 'error'>;
}

/** What a run counts: files deleted, files an activity names and has again, and activities busy and failed. */
export type RemovedFileCounts = Readonly<Record<'deleted' | 'kept' | 'busy' | 'failed', number>>;

/** The kind of a failure: the error's class and code, never its message. */
const kindOf = (error: unknown): string =>
  error instanceof Error ? `${error.name} ${String((error as { code?: unknown }).code)}` : 'unknown';

/**
 * Deletes every removed file whose time is over, one activity after the other, the longest removed first.
 * @param deps - Database, write lock, the deletion for one activity, and the logger.
 * @param now - The run's moment.
 * @param stopped - Aborted when the server stops.
 * @returns What it counted.
 * @spec H5P-004
 */
export async function cleanUpRemovedFiles(
  deps: RemovedFileCleanupDeps,
  now: Date,
  stopped?: AbortSignal,
): Promise<RemovedFileCounts> {
  const activities = await deps.db.h5PContentFile.groupBy({
    by: ['contentId'],
    where: { removedAt: { lte: deletableUntil(now) } },
    orderBy: { _min: { removedAt: 'asc' } },
  });
  const counts = { deleted: 0, kept: 0, busy: 0, failed: 0 };
  const told = new Set<string>();
  for (const { contentId } of activities) {
    if (stopped?.aborted) break;
    try {
      const done = await deps.writeLock.hold(contentId, (lease) =>
        deps.deleteRemovedFiles(contentId, now, () => lease.confirm()),
      );
      counts.deleted += done.deleted;
      counts.kept += done.kept;
    } catch (error) {
      if (stopped?.aborted) break;
      if (isAuthError(error, 'hvl:content-changed')) {
        counts.busy += 1;
        continue;
      }
      counts.failed += 1;
      if (told.has(kindOf(error))) continue;
      told.add(kindOf(error));
      // WHY: a count alone says nothing about why a file stays past its time.
      const about = { job: JOB_NAME, contentId, err: error };
      deps.logger.error(about, 'removed file clean-up failed for an activity');
    }
  }
  return counts;
}

/**
 * The job as the server runs it.
 * @param deps - Database, Redis client, logger and the deletion for one activity.
 * @returns The job, not yet started.
 */
export function removedFileCleanupJob(
  deps: Omit<RemovedFileCleanupDeps, 'writeLock' | 'logger'> & {
    readonly redis: Redis;
    readonly logger: Logger;
  },
): LeasedIntervalJob {
  const { redis, logger } = deps;
  const writeLock = new RedisContentWriteLock(redis);
  return new LeasedIntervalJob({
    name: JOB_NAME,
    label: 'removed file clean-up',
    leaseKey: REMOVED_FILE_LEASE_KEY,
    intervalMs: REMOVED_FILE_INTERVAL_MS,
    firstRunMs: REMOVED_FILE_FIRST_RUN_MS,
    redis,
    run: (now, stopped) => cleanUpRemovedFiles({ ...deps, writeLock }, now, stopped),
    logger,
  });
}
