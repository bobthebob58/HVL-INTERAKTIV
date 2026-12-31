/**
 * deepLinkActivities — what the Deep Linking picker offers an author, and the check of what they chose.
 *
 * Why: LTI-005 lets an author pick existing activities to place in Canvas; these are their own and co-authored
 *      activities (D-061). Drafts are listed so the author sees them, but cannot be returned to Canvas (LTI-005
 *      acceptance, PROD-004).
 * Spec: LTI-005, PROD-005, PROD-004, PROD-016, LTI-012
 * Invariants:
 *   - SPEC-DEVIATION: D-101 — no content bank in the list; it passes to HVL's
 *     bachelor students (docs/handoff/canvas-studio.md). A new activity is made in a new tab of the portal and comes
 *     back to this list (D-201).
 *   - Only activities the author owns or co-authors are listed or accepted, and an answer never tells whether
 *     anything else exists. An archived activity is neither listed nor accepted (PROD-016, D-181).
 *   - A chosen draft is refused with 409 `hvl:deep-link-draft`, before any JWT is signed.
 *   - A chosen ID the author may not place (archived or handed over after the page was drawn, someone else's, or
 *     unknown) is refused with 404 `hvl:deep-link-choice-gone` (D-210). SECURITY: the answer is the same whether
 *     the activity exists or not, and carries no title; the page names the activity from its own list.
 *   - The list is bounded and ordered by last change, newest first.
 *   - For a graded placement each activity that sends Canvas no score as it is set up carries the reason (D-115,
 *     ./noScoreActivities.ts); it stays selectable, since the teacher may still want the assignment.
 * Collaborators: ./deepLinkRoutes.ts, ./deepLinkItems.ts, ./noScoreActivities.ts, ../../http/authErrors.ts,
 *   ../../h5p/contentIds.ts, ../../h5p/scores/noScoreReason.ts.
 * Tests: apps/server/test/lti/deepLinking/deepLinkActivities.int.test.ts,
 *   apps/server/test/lti/deepLinking/noScoreNotice.int.test.ts, apps/server/test/content/archivedHidden.int.test.ts,
 *   apps/server/test/lti/deepLinking/deepLinkChoiceGone.int.test.ts
 */
import { isContentUuid } from '../../h5p/contentIds.js';
import type { NoScoreReason } from '../../h5p/scores/noScoreReason.js';
import { authError } from '../../http/authErrors.js';
import type { Database } from '../../infra/prismaClient.js';
import { noScoreReasons } from './noScoreActivities.js';

/** The most activities the picker lists. */
export const PICKER_LIMIT = 200;

/** One activity in the picker. */
export interface PickerActivity {
  /** `H5PContent.id`. */
  readonly id: string;
  /** Its title. */
  readonly title: string;
  /** Its main content type, e.g. `H5P.MultiChoice`. */
  readonly mainLibrary: string;
  /** Only published activities can be placed. */
  readonly selectable: boolean;
  /** For a graded placement: why Canvas will never get a score from it (D-115); absent when it can. */
  readonly noScore?: NoScoreReason;
}

// WHY: an archived activity cannot be placed in Canvas, as it cannot be opened there (D-181).
const ownOrCoAuthored = (userId: string) => ({
  archivedAt: null,
  OR: [{ ownerUserId: userId }, { collaborators: { some: { userId } } }],
});

/**
 * Lists the activities an author may place.
 * @param db - The database.
 * @param userId - The author's `User.id`.
 * @param options - `graded`: the placement creates a gradebook column, so activities that send no score say why.
 * @returns Own and co-authored activities, newest first; drafts marked not selectable.
 */
export async function listPickerActivities(
  db: Database,
  userId: string,
  options: { readonly graded?: boolean } = {},
): Promise<PickerActivity[]> {
  const rows = await db.h5PContent.findMany({
    where: ownOrCoAuthored(userId),
    select: { id: true, title: true, mainLibrary: true, status: true },
    orderBy: { updatedAt: 'desc' },
    take: PICKER_LIMIT,
  });
  // PEDAGOGY: only a graded placement makes a gradebook column, so only there does "no score" matter (D-115).
  const noScore = options.graded ? await noScoreReasons(db, rows) : new Map<string, NoScoreReason>();
  return rows.map((row) => {
    const reason = noScore.get(row.id);
    return {
      id: row.id,
      title: row.title,
      mainLibrary: row.mainLibrary,
      selectable: row.status === 'published',
      ...(reason ? { noScore: reason } : {}),
    };
  });
}

/**
 * Checks what an author chose and returns the chosen activities in the order given.
 * @param db - The database.
 * @param userId - The author's `User.id`.
 * @param contentIds - The chosen activity IDs.
 * @returns ID and title of each.
 * @throws HttpError 404 `hvl:activity-unavailable` for no ID or one that is not an activity ID, 404
 *   `hvl:deep-link-choice-gone` for an ID the author may not place now, 409 `hvl:deep-link-draft` for a draft.
 */
export async function chosenActivities(
  db: Database,
  userId: string,
  contentIds: readonly string[],
): Promise<{ id: string; title: string }[]> {
  const unique = [...new Set(contentIds)];
  if (unique.length === 0 || !unique.every(isContentUuid)) throw authError('hvl:activity-unavailable');
  const rows = await db.h5PContent.findMany({
    where: { id: { in: unique }, ...ownOrCoAuthored(userId) },
    select: { id: true, title: true, status: true },
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  return unique.map((id) => {
    const row = byId.get(id);
    // SECURITY: an ID that exists but is someone else's gets the same answer as one that does not exist.
    if (!row) throw authError('hvl:deep-link-choice-gone');
    if (row.status !== 'published') throw authError('hvl:deep-link-draft');
    return { id: row.id, title: row.title };
  });
}
