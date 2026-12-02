/**
 * ArchivedContentRemovalJob — removes the activities archived 30 days or more ago, ten minutes after the start and
 * then every hour, on one server node.
 *
 * Why: an archived activity can be restored for 30 days (PROD-016, D-181); after that its files, saved progress,
 *      results and Canvas placements go, as a delete took them before. A Redis lease (../jobs/LeasedIntervalJob.ts)
 *      keeps the work to one node per hour, like the other clean-up jobs.
 * Spec: PROD-016, DATA-007
 * Invariants:
 *   - Removes only activities whose `archivedAt` is 30 days or more before the run's moment; a newer archive and a
 *     live activity stay. Each removal reads the activity again under its write lock (./ContentDeleter.ts), so one
 *     restored in the meantime stays too.
 *   - One activity at a time, oldest archive first, at most `ARCHIVE_REMOVAL_BATCH` removed per run and at most ten
 *     times as many tried; the next run takes the rest. A removal that fails is counted and tried again the next run;
 *     within a run an activity is tried once, so ones that keep failing do not hold back the others. A run that
 *     outlasts its lease (slow storage) can overlap the next node's run; each removal holds its activity's write
 *     lock and reads it again, so none is done twice.
 *   - Each removal writes `content.delete` with no actor (./ContentDeleter.ts). The run's own log line carries only
 *     the counts.
 *   - A removal that fails is logged at error level with the activity's ID and the error, so the reason for a
 *     `failed` count can be found (D-189). PRIVACY: an ID and an error, never a title or a person.
 *   - The first run comes ten minutes after `start()`, so a server that restarts more often than hourly still removes
 *     what is due (../jobs/LeasedIntervalJob.ts, D-189).
 * Collaborators: ./ContentDeleter.ts, ../h5p/storage/PrismaContentStorage.ts, ../jobs/LeasedIntervalJob.ts,
 *   ../server/main.ts.
 * Tests: apps/server/test/content/archivedContentRemoval.int.test.ts,
 *   apps/server/test/content/archiveRepairs.int.test.ts, apps/server/test/jobs/leasedFirstRun.test.ts
 */
import type { Logger } from 'pino';
import type { Database } from '../infra/prismaClient.js';
import type { Redis } from '../infra/redisClient.js';
import type { JobClock } from '../jobs/jobClock.js';
import { LeasedIntervalJob } from '../jobs/LeasedIntervalJob.js';
import { ContentDeleter, type ContentDeletion } from './ContentDeleter.js';
import { RedisContentWriteLock } from './ContentWriteLock.js';

/** How long an archived activity can be restored before it is removed (PROD-016, D-181). */
export const ARCHIVE_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
/** Default interval: one hour. */
export const ARCHIVE_REMOVAL_INTERVAL_MS = 60 * 60 * 1000;
/** Time from `start()` to the first run: ten minutes. */
export const ARCHIVE_REMOVAL_FIRST_RUN_MS = 10 * 60 * 1000;
/** Redis key of the lease. */
export const ARCHIVE_REMOVAL_LEASE_KEY = 'hvli:content:archive-removal';
/** The most activities one run removes. */
export const ARCHIVE_REMOVAL_BATCH = 100;
const JOB_NAME = 'archived-content-removal';

/** What the removal needs. */
export interface ArchiveRemovalDeps {
  readonly db: Pick<Database, 'h5PContent'>;
  /** Removes one activity under its write lock and records it. */
  readonly deleter: ContentDeletion;
  /** Removes an activity's files and row (the storage's delete). */
  readonly remove: (contentId: string) => Promise<void>;
  /** Where a failed removal is logged with its reason; the job passes its own. */
  readonly logger?: Pick<Logger, 'error'>;
}

/** What one run did. */
export interface ArchiveRemovalCounts {
  readonly removed: number;
  readonly failed: number;
}

/**
 * Removes every activity archived 30 days or more before `now`, up to `batch` of them.
 * @param deps - The database, the deleter and the storage's delete.
 * @param now - The run's moment.
 * @param batch - The most removals of one run; at most ten times as many activities are tried.
 * @returns How many were removed and how many failed.
 * @spec PROD-016
 */
export async function removeExpiredArchives(
  deps: ArchiveRemovalDeps,
  now: Date,
  batch = ARCHIVE_REMOVAL_BATCH,
): Promise<ArchiveRemovalCounts> {
  const cutoff = new Date(now.getTime() - ARCHIVE_RETENTION_MS);
  // WHY: one failure (a busy activity, a storage error) must not keep the others in the archive past 30 days, so an
  // activity tried in this run is not asked for again, and failures do not use up the batch.
  const tries = batch * 10;
  const tried: string[] = [];
  let removed = 0;
  let failed = 0;
  while (removed < batch && tried.length < tries) {
    const due = await deps.db.h5PContent.findMany({
      where: { archivedAt: { lte: cutoff }, id: { notIn: tried } },
      orderBy: [{ archivedAt: 'asc' }, { id: 'asc' }],
      take: Math.min(batch - removed, tries - tried.length),
      select: { id: true },
    });
    if (due.length === 0) break;
    for (const { id } of due) {
      tried.push(id);
      try {
        if (await deps.deleter.removeArchived(id, cutoff, () => deps.remove(id))) removed += 1;
      } catch (error) {
        failed += 1;
        // WHY: a count alone says nothing about why an activity stays past its 30 days (D-189).
        deps.logger?.error(
          { job: JOB_NAME, contentId: id, err: error },
          'archived content removal failed for one activity',
        );
      }
    }
  }
  return { removed, failed };
}

/** Inputs of the job. */
export interface ArchivedContentRemovalOptions extends ArchiveRemovalDeps {
  /** Redis client that holds the lease. */
  readonly redis: Pick<Redis, 'set'>;
  readonly logger: Logger;
  /** Time between runs; defaults to one hour. */
  readonly intervalMs?: number;
  /** The clock; tests pass a fixed one. */
  readonly clock?: JobClock;
}

/** Periodic, cluster-wide single-run removal of activities whose 30 days in the archive are over. */
export class ArchivedContentRemovalJob extends LeasedIntervalJob {
  /** @param options - Database, deleter, storage delete, Redis client, logger, and an optional interval and clock. */
  constructor(options: ArchivedContentRemovalOptions) {
    super({
      name: JOB_NAME,
      label: 'archived content removal',
      leaseKey: ARCHIVE_REMOVAL_LEASE_KEY,
      intervalMs: options.intervalMs ?? ARCHIVE_REMOVAL_INTERVAL_MS,
      firstRunMs: ARCHIVE_REMOVAL_FIRST_RUN_MS,
      redis: options.redis,
      run: async (now) => ({ ...(await removeExpiredArchives(options, now)) }),
      logger: options.logger,
      ...(options.clock ? { clock: options.clock } : {}),
    });
  }
}

/**
 * The job as the server runs it: the activities' Redis write lock and the H5P content storage's delete.
 * @param deps - Database, Redis client, logger and the content storage (../h5p/storage/PrismaContentStorage.ts).
 * @returns The job, not yet started.
 */
export function serverArchiveRemovalJob(deps: {
  readonly db: Database;
  readonly redis: Redis;
  readonly logger: Logger;
  readonly storage: { deleteContent(contentId: string): Promise<void> };
}): ArchivedContentRemovalJob {
  const writeLock = new RedisContentWriteLock(deps.redis);
  const deleter = new ContentDeleter({ db: deps.db, writeLock, logger: deps.logger });
  return new ArchivedContentRemovalJob({ ...deps, deleter, remove: (id) => deps.storage.deleteContent(id) });
}
