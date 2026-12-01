/**
 * adminContentList — the admin page's list: every activity, live or archived, with its owner's display name, state and
 * last change, newest change first, 50 a page, searchable by title or owner's name.
 *
 * Why: an admin needs to see who owns what, to hand an activity over when a teacher leaves HVL and to restore what was
 *      archived (PROD-017, D-182, Q27).
 * Spec: PROD-017
 * Invariants:
 *   - Every activity, private drafts and archived ones included; the admin could already open each (H5P-006).
 *   - The search matches part of the title or of the owner's display name, in any case; `%`, `_` and `\` are matched
 *     as themselves (`escapeLike`).
 *   - Newest change first, ties by ID, so a page never repeats or skips an activity while nothing changes.
 *   - PRIVACY: the owner is named by display name only; no e-mail address, Feide ID, user ID, learner answer, result
 *     or count leaves this module.
 * Collaborators: ../learningDesign/collaboration/PeopleDirectory.ts (`escapeLike`),
 *   ../content/ArchivedContentRemovalJob.ts (`ARCHIVE_RETENTION_MS`), ../http/api/adminRoutes.ts,
 *   @hvl-interaktiv/api-contract.
 * Tests: apps/server/test/http/api/adminRoutes.int.test.ts
 */
import { ADMIN_CONTENT_PAGE_SIZE, type AdminContentPage } from '@hvl-interaktiv/api-contract';
import { ARCHIVE_RETENTION_MS } from '../content/ArchivedContentRemovalJob.js';
import type { Database } from '../infra/prismaClient.js';
import { escapeLike } from '../learningDesign/collaboration/PeopleDirectory.js';

/** What the list is asked for. */
export interface AdminContentRequest {
  /** Part of a title or an owner's name, trimmed. */
  readonly q?: string | undefined;
  /** The page, from 1. */
  readonly page?: number | undefined;
}

/**
 * One page of every activity.
 * @param db - The database.
 * @param request - The search and the page.
 * @returns The page, its size and the number of activities that match.
 * @spec PROD-017
 */
export async function adminContentPage(
  db: Pick<Database, 'h5PContent'>,
  request: AdminContentRequest,
): Promise<AdminContentPage> {
  const page = request.page ?? 1;
  // SECURITY: Prisma passes `contains` to ILIKE unescaped, so `%` or `_` would match every title.
  const contains =
    request.q === undefined ? undefined : { contains: escapeLike(request.q), mode: 'insensitive' as const };
  const where = contains ? { OR: [{ title: contains }, { owner: { displayName: contains } }] } : {};
  const [rows, total] = await Promise.all([
    db.h5PContent.findMany({
      where,
      select: {
        id: true,
        title: true,
        status: true,
        archivedAt: true,
        updatedAt: true,
        owner: { select: { displayName: true } },
      },
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * ADMIN_CONTENT_PAGE_SIZE,
      take: ADMIN_CONTENT_PAGE_SIZE,
    }),
    db.h5PContent.count({ where }),
  ]);
  return {
    items: rows.map((row) => ({
      id: row.id,
      title: row.title,
      // PRIVACY: the display name only; an empty one is unknown.
      ownerName: row.owner.displayName ? row.owner.displayName : null,
      status: row.status,
      archivedAt: row.archivedAt?.toISOString() ?? null,
      removeAfter: row.archivedAt
        ? new Date(row.archivedAt.getTime() + ARCHIVE_RETENTION_MS).toISOString()
        : null,
      updatedAt: row.updatedAt.toISOString(),
    })),
    page,
    pageSize: ADMIN_CONTENT_PAGE_SIZE,
    total,
  };
}
