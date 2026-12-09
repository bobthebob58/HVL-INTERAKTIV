/**
 * ContentDeleter — removes an activity whose 30 days in the archive are over, under its write lock, and records it.
 *
 * Why: no route deletes an activity directly. A delete archives it (D-181, ./ContentArchiver.ts), and the
 *      removal job (./ArchivedContentRemovalJob.ts) removes it once its 30 days in the archive are over
 *      (D-117). The removal and a restore, a save or a publish of the same activity must not run into each
 *      other, on any node.
 * Spec: PROD-016, H5P-006, DATA-007
 * Invariants:
 *   - The removal holds the same ContentWriteLock as saves, publishes and archives (D-074), and confirms its lease
 *     just before anything is removed; a lease no longer its own is 409 `hvl:content-changed` and nothing goes (D-179).
 *   - Under the lock it reads the activity again: one restored in the meantime, archived after the cutoff, or gone is
 *     left as it is, and nothing is recorded.
 *   - One `content.delete` audit event per removed activity, written after the removal succeeded, with no actor: the
 *     job removes it, not a person. Its target is the activity; its details are the owner's `User.id` and the status
 *     the activity had. No title and no other text (DATA-007).
 *   - An audit row that cannot be written after the removal does not undo it: the activity is gone, so the removal
 *     counts, and the missing row is logged at error level with the activity's ID and the error (D-189).
 * Collaborators: ./ContentWriteLock.ts, ./publishingDeps.ts, ./ArchivedContentRemovalJob.ts,
 *   ../h5p/storage/PrismaContentStorage.ts (its `deleteContent` removes the files and the row).
 * Tests: apps/server/test/content/archivedContentRemoval.int.test.ts,
 *   apps/server/test/content/archiveRepairs.int.test.ts
 */
import type { Logger } from 'pino';
import { IN_PROCESS_WRITE_LOCK } from './ContentWriteLock.js';
import type { PublishingDeps } from './publishingDeps.js';

/** The removal of an archived activity, as the removal job runs it. */
export interface ContentDeletion {
  /**
   * Removes an activity archived at or before `cutoff`, while no save, publish, archive or restore of it runs.
   * @param contentId - The stored activity ID.
   * @param cutoff - The latest archive moment that is removed.
   * @param remove - Removes the files and the row (the storage's delete); everything else goes by cascade.
   * @returns True when it removed the activity; false when it was no longer archived before the cutoff.
   * @throws HttpError 409 `hvl:content-changed` when another change holds the activity for longer than the lock's
   *   wait, or when the lease is no longer this removal's at its confirmation (D-179); Redis's error at that
   *   confirmation; whatever `remove` throws.
   */
  removeArchived(contentId: string, cutoff: Date, remove: () => Promise<void>): Promise<boolean>;
}

/** The removal on PostgreSQL, with the write lock of the publish flow. */
export class ContentDeleter implements ContentDeletion {
  /**
   * @param deps - The database, the write lock (the same lock as the publish API's and the save gate's), and where a
   *   missing audit row is logged.
   */
  constructor(
    private readonly deps: Pick<PublishingDeps, 'db' | 'writeLock'> & {
      readonly logger?: Pick<Logger, 'error'>;
    },
  ) {}

  /** {@inheritDoc ContentDeletion.removeArchived} */
  async removeArchived(contentId: string, cutoff: Date, remove: () => Promise<void>): Promise<boolean> {
    const { db } = this.deps;
    const lock = this.deps.writeLock ?? IN_PROCESS_WRITE_LOCK;
    return lock.hold(contentId, async (lease) => {
      const row = await db.h5PContent.findUnique({
        where: { id: contentId },
        select: { id: true, ownerUserId: true, status: true, archivedAt: true },
      });
      // WHY: a restore may have run since the job listed it; only what is still archived before the cutoff goes.
      if (!row?.archivedAt || row.archivedAt > cutoff) return false;
      // SECURITY: the lease must still be this removal's, or a restore or a save may be changing the activity.
      await lease.confirm();
      await remove();
      try {
        await db.auditEvent.create({
          data: {
            actorUserId: null,
            action: 'content.delete',
            targetType: 'H5PContent',
            targetId: row.id,
            // PRIVACY: IDs and a status word only; the title is free text and is not kept (DATA-007).
            details: { ownerUserId: row.ownerUserId, status: row.status },
          },
        });
      } catch (error) {
        // WHY: the activity is gone and cannot be removed again; the log keeps its ID and the error, no more.
        this.deps.logger?.error(
          { contentId: row.id, err: error },
          'archived activity removed, but its content.delete audit row was not written',
        );
      }
      return true;
    });
  }
}
