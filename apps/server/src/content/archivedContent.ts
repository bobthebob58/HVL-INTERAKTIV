/**
 * archivedContent — what the archive pages read: a person's own archived activities with the date each will be
 * removed, and the number of Canvas courses an activity has been opened in.
 *
 * Why: an archived activity leaves every list at once (D-181), so its owner needs one place to find it again and
 *      restore it within 30 days (PROD-016). Before archiving, the «Arkiver» (Archive) question says how
 *      many Canvas courses will show «Ikkje tilgjengeleg» (Not available) until a restore, since archiving
 *      reaches into courses the teacher may forget.
 * Spec: PROD-016
 * Invariants:
 *   - The list holds only the person's own archived activities whose 30 days have not passed (no restore is possible
 *     after, ./ContentArchiver.ts), the latest archived first, at most `ARCHIVED_LIST_MAX`; an admin's list is their
 *     own too (the admin page lists everyone's, D-182).
 *   - `removeAfter` is `archivedAt` plus `ARCHIVE_RETENTION_MS`, the cutoff ./ArchivedContentRemovalJob.ts uses.
 *   - The count is of distinct courses (platform and course context), whatever the number of links in each. It is a
 *     lower bound: a placement is recorded when the activity is first opened from a course, not when a teacher picks
 *     it there (Deep Linking), so a course where nobody has opened it yet is not counted. The question therefore
 *     says «at least», and names Canvas also when the count is 0 (D-189).
 *   - PRIVACY: ID, title and dates only; the count is a number, never a course name or a learner.
 * Collaborators: ./ArchivedContentRemovalJob.ts, ../http/api/contentArchiveRoutes.ts, @hvl-interaktiv/api-contract.
 * Tests: apps/server/test/http/api/archiveRoutes.int.test.ts
 */
import type { ArchivedContentList } from '@hvl-interaktiv/api-contract';
import type { Database } from '../infra/prismaClient.js';
import { ARCHIVE_RETENTION_MS } from './ArchivedContentRemovalJob.js';

/** The most archived activities the owner's list shows. */
export const ARCHIVED_LIST_MAX = 200;

/**
 * A person's own archived activities.
 * @param db - The database.
 * @param ownerUserId - The person's `User.id`.
 * @param now - The time now; an activity archived 30 days or more before it is left out.
 * @returns The list, the latest archived first, each with the earliest moment it is removed.
 * @spec PROD-016
 */
export async function archivedContentOf(
  db: Pick<Database, 'h5PContent'>,
  ownerUserId: string,
  now: Date,
): Promise<ArchivedContentList> {
  const rows = await db.h5PContent.findMany({
    where: { ownerUserId, archivedAt: { gt: new Date(now.getTime() - ARCHIVE_RETENTION_MS) } },
    select: { id: true, title: true, archivedAt: true },
    orderBy: [{ archivedAt: 'desc' }, { id: 'desc' }],
    take: ARCHIVED_LIST_MAX,
  });
  return {
    items: rows.flatMap(({ id, title, archivedAt }) =>
      archivedAt
        ? [
            {
              id,
              title,
              archivedAt: archivedAt.toISOString(),
              removeAfter: new Date(archivedAt.getTime() + ARCHIVE_RETENTION_MS).toISOString(),
            },
          ]
        : [],
    ),
  };
}

/**
 * In how many Canvas courses an activity has been opened: at least so many courses hold it.
 * @param db - The database.
 * @param contentId - The canonical activity ID.
 * @returns The number of distinct courses with a recorded placement; a lower bound (see the invariants).
 * @spec PROD-016
 */
export async function canvasCourseCount(
  db: Pick<Database, 'ltiPlacement'>,
  contentId: string,
): Promise<number> {
  const courses = await db.ltiPlacement.findMany({
    where: { contentId },
    select: { platformId: true, contextId: true },
    distinct: ['platformId', 'contextId'],
  });
  return courses.length;
}
