/**
 * ContentArchiver — archives and restores an activity (PROD-016, D-181).
 *
 * Why: a delete could not be undone, and it took the learners' saved progress, results and Canvas placements with it.
 *      Archiving hides an activity everywhere at once and keeps every row and file, so a restore within 30 days brings
 *      it back exactly as it was; ./ArchivedContentRemovalJob.ts then removes it as a delete did.
 * Spec: PROD-016, H5P-006, DATA-007
 * Invariants:
 *   - Only the owner or an admin archives or restores. A co-author is 403 `hvl:owner-only`; anyone else is 404
 *     `hvl:activity-unavailable`, as for an unknown ID (D-066). Who may is read from the row itself, twice: before
 *     the lock, so a person with no part in the activity never holds or queues on its lock (D-189), and again under
 *     it, since the activity may have changed hands or state while the change waited.
 *   - Archiving needs a live activity and restoring an archived one whose 30 days have not passed; otherwise 404, as
 *     for an unknown ID. Past its 30 days an activity is the removal job's, which removes its files before its row.
 *   - Runs under the activity's ContentWriteLock (D-074) and confirms its lease just before it writes (D-179), so it
 *     never cuts into a save, a publish or the removal job.
 *   - Only `archivedAt` changes; `updatedAt` keeps its value, so a restored activity is exactly as it was.
 *   - The change and its audit event are one transaction: `content.archive` or `content.restore`, the actor, the
 *     activity, and as details the owner's `User.id` and the status. No title and no other text (DATA-007).
 * Collaborators: ./ContentWriteLock.ts, ./publishingDeps.ts, ../http/routes/contentRoutes.ts,
 *   ../http/api/contentArchiveRoutes.ts, ./contentRouteGuards.ts.
 * Tests: apps/server/test/http/api/archiveRoutes.int.test.ts, apps/server/test/content/deleteRace.int.test.ts,
 *   apps/server/test/content/lostWriteLease.int.test.ts, apps/server/test/http/contentSave.int.test.ts,
 *   apps/server/test/content/archiveRepairs.int.test.ts
 */
import { isContentUuid } from '../h5p/contentIds.js';
import { authError } from '../http/authErrors.js';
import { learningDesignError } from '../http/learningDesignErrors.js';
import { ARCHIVE_RETENTION_MS } from './ArchivedContentRemovalJob.js';
import { IN_PROCESS_WRITE_LOCK } from './ContentWriteLock.js';
import type { PublishingDeps } from './publishingDeps.js';

/** Who archives or restores. */
export interface ArchiveActor {
  /** `User.id` of the person. */
  readonly userId: string;
  /** Holds the admin role from a Feide login (an LTI launch never does). */
  readonly admin: boolean;
}

/** Archiving and restoring an activity, as the routes use it. */
export interface ContentArchiving {
  /**
   * Archives a live activity.
   * @param contentId - The ID from the request (untrusted).
   * @param actor - Who archives.
   * @throws HttpError 404 `hvl:activity-unavailable`; 403 `hvl:owner-only`; 409 `hvl:content-changed`.
   */
  archive(contentId: string, actor: ArchiveActor): Promise<void>;
  /**
   * Restores an archived activity exactly as it was.
   * @param contentId - The ID from the request (untrusted).
   * @param actor - Who restores.
   * @throws HttpError 404 `hvl:activity-unavailable`; 403 `hvl:owner-only`; 409 `hvl:content-changed`.
   */
  restore(contentId: string, actor: ArchiveActor): Promise<void>;
}

type Change = 'archive' | 'restore';

/** Archiving and restoring on PostgreSQL, under the write lock of the publish flow. */
export class ContentArchiver implements ContentArchiving {
  /** @param deps - The database, the clock and the write lock (the same lock as saves, publishes and the removal). */
  constructor(private readonly deps: Pick<PublishingDeps, 'db' | 'clock' | 'writeLock'>) {}

  /** {@inheritDoc ContentArchiving.archive} */
  archive(contentId: string, actor: ArchiveActor): Promise<void> {
    return this.change('archive', contentId, actor);
  }

  /** {@inheritDoc ContentArchiving.restore} */
  restore(contentId: string, actor: ArchiveActor): Promise<void> {
    return this.change('restore', contentId, actor);
  }

  private async change(change: Change, contentId: string, actor: ArchiveActor): Promise<void> {
    // SECURITY: a malformed ID would make PostgreSQL raise an error; unknown is the answer.
    if (!isContentUuid(contentId)) throw authError('hvl:activity-unavailable');
    const id = contentId.toLowerCase();
    const { db } = this.deps;
    const lock = this.deps.writeLock ?? IN_PROCESS_WRITE_LOCK;
    // SECURITY: refused before the lock, so a person with no part in an activity can neither hold its lock nor queue
    // on it (D-189). The lock is then taken only for the owner or an admin, and the row is read again under it.
    await this.allowed(change, id, actor);
    await lock.hold(id, async (lease) => {
      const row = await this.allowed(change, id, actor);
      // SECURITY: the lease must still be this change's, or a save may be writing the activity (D-179).
      await lease.confirm();
      await db.$transaction([
        db.h5PContent.update({
          where: { id },
          // WHY: `updatedAt` is set to its own value, so Prisma does not move it; the activity stays as it was.
          data: { archivedAt: change === 'archive' ? this.deps.clock() : null, updatedAt: row.updatedAt },
        }),
        db.auditEvent.create({
          data: {
            actorUserId: actor.userId,
            action: `content.${change}`,
            targetType: 'H5PContent',
            targetId: id,
            // PRIVACY: IDs and a status word only; the title is free text and is not kept (DATA-007).
            details: { ownerUserId: row.ownerUserId, status: row.status },
          },
        }),
      ]);
    });
  }

  /** Reads the activity and returns it when the person may make this change to it now; throws otherwise. */
  private async allowed(change: Change, id: string, actor: ArchiveActor) {
    const row = await this.deps.db.h5PContent.findUnique({
      where: { id },
      select: {
        ownerUserId: true,
        status: true,
        archivedAt: true,
        updatedAt: true,
        collaborators: { where: { userId: actor.userId, role: 'coauthor' }, select: { userId: true } },
      },
    });
    const owns = row !== null && (actor.admin || row.ownerUserId === actor.userId);
    // SECURITY: a co-author learns that only the owner may; anyone else learns nothing (D-066).
    if (row && !owns && row.collaborators.length > 0) throw learningDesignError('hvl:owner-only');
    // WHY: past its 30 days the removal job may already have removed the files, so it cannot come back whole.
    const expired =
      row?.archivedAt && row.archivedAt.getTime() + ARCHIVE_RETENTION_MS <= this.deps.clock().getTime();
    if (!row || !owns || (row.archivedAt !== null) !== (change === 'restore') || expired) {
      throw authError('hvl:activity-unavailable');
    }
    return row;
  }
}
