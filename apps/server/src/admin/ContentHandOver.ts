/**
 * ContentHandOver — an admin hands an activity over to another owner (PROD-017, D-182).
 *
 * Why: without a hand-over a teacher who leaves HVL would keep their activities (Q27). An admin gives one
 *      to a colleague the co-author search can find; the previous owner loses access, since keeping them on
 *      as a co-author was rejected (D-182).
 * Spec: PROD-017, DATA-007, PROD-007
 * Invariants:
 *   - The new owner must be findable HVL staff now (`findableStaffWhere`, D-090) and not the owner already; otherwise
 *     400 `hvl:owner-not-eligible` and nothing changes. An unknown or malformed ID is 404 `hvl:activity-unavailable`.
 *   - Runs under the activity's ContentWriteLock (D-074), confirms its lease just before it writes (D-179), and makes
 *     every change in one transaction: the new owner; the new owner's co-authorship removed (other co-authors stay);
 *     the bank listing cleared with cause `handover`, since the new owner did not choose it; and `content.owner.change`
 *     with both `User.id`s as details and the admin as actor. No name and no title is kept (DATA-007).
 *   - Live and archived activities alike: an archived one is handed over still archived, so the new owner finds it
 *     under «Arkivert» (Archived) and may restore it. The activity's `updatedAt` keeps its value: its
 *     content did not change, and the admin list, newest change first, keeps its order.
 * Collaborators: ../content/ContentWriteLock.ts, ../learningDesign/collaboration/staffEligibility.ts,
 *   ../learningDesign/collaboration/bankListingWrites.ts, ../http/api/adminRoutes.ts.
 * Tests: apps/server/test/http/api/adminHandOver.int.test.ts, apps/server/test/admin/handOverRace.int.test.ts
 */
import type { HandOverResponse } from '@hvl-interaktiv/api-contract';
import { IN_PROCESS_WRITE_LOCK } from '../content/ContentWriteLock.js';
import type { PublishingDeps } from '../content/publishingDeps.js';
import { isContentUuid } from '../h5p/contentIds.js';
import { authError } from '../http/authErrors.js';
import { learningDesignError } from '../http/learningDesignErrors.js';
import { clearBankListing } from '../learningDesign/collaboration/bankListingWrites.js';
import { findableStaffWhere } from '../learningDesign/collaboration/staffEligibility.js';

/** The audit action of a hand-over. */
export const OWNER_CHANGE_ACTION = 'content.owner.change';

/** Hands activities over, on PostgreSQL, under the write lock of the publish flow. */
export class ContentHandOver {
  /** @param deps - The database, the clock and the write lock (the same lock as saves, publishes and archives). */
  constructor(private readonly deps: Pick<PublishingDeps, 'db' | 'clock' | 'writeLock'>) {}

  /**
   * Gives an activity to a new owner.
   * @param contentId - The ID from the request path (untrusted).
   * @param newOwnerId - The new owner's `User.id`, from the request body (a UUID; untrusted).
   * @param adminUserId - The admin who hands it over.
   * @returns The new owner's display name.
   * @throws HttpError 404 `hvl:activity-unavailable`; 400 `hvl:owner-not-eligible`; 409 `hvl:content-changed`.
   * @spec PROD-017
   */
  async handOver(contentId: string, newOwnerId: string, adminUserId: string): Promise<HandOverResponse> {
    // SECURITY: a malformed ID would make PostgreSQL raise an error; unknown is the answer.
    if (!isContentUuid(contentId)) throw authError('hvl:activity-unavailable');
    const id = contentId.toLowerCase();
    const { db } = this.deps;
    const lock = this.deps.writeLock ?? IN_PROCESS_WRITE_LOCK;
    return lock.hold(id, async (lease) => {
      const row = await db.h5PContent.findUnique({
        where: { id },
        select: { ownerUserId: true, updatedAt: true },
      });
      if (!row) throw authError('hvl:activity-unavailable');
      // PRIVACY: only staff the co-author search could find may receive an activity (D-090, D-182).
      const eligible = await db.user.findFirst({
        where: { id: newOwnerId, ...findableStaffWhere(this.deps.clock()) },
        select: { id: true, displayName: true },
      });
      // WHY: the stored ID, not the body's spelling: PostgreSQL matches a UUID in any case, a string compare does not.
      if (!eligible || eligible.id === row.ownerUserId) throw learningDesignError('hvl:owner-not-eligible');
      const to = eligible.id;
      // SECURITY: the lease must still be this hand-over's, or a save may be writing the activity (D-179).
      await lease.confirm();
      await db.$transaction(async (tx) => {
        // WHY: `updatedAt` is set to its own value, so Prisma does not move it (as ./../content/ContentArchiver.ts does).
        await tx.h5PContent.update({ where: { id }, data: { ownerUserId: to, updatedAt: row.updatedAt } });
        await tx.contentCollaborator.deleteMany({ where: { contentId: id, userId: to } });
        await clearBankListing(tx, { contentId: id, actorUserId: adminUserId }, 'handover');
        await tx.auditEvent.create({
          data: {
            actorUserId: adminUserId,
            action: OWNER_CHANGE_ACTION,
            targetType: 'H5PContent',
            targetId: id,
            // PRIVACY: the two accounts' IDs only, never a name (DATA-007).
            details: { from: row.ownerUserId, to },
          },
        });
      });
      return { ownerName: eligible.displayName ? eligible.displayName : null };
    });
  }
}
