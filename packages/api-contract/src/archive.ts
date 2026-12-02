/**
 * archive — the shapes of archiving: the owner's list of archived activities and the number of Canvas courses an
 * activity is placed in, which the «Arkiver» question names.
 *
 * Why: an activity is archived instead of deleted, hidden at once and restorable for 30 days (PROD-016, D-181). Its
 *      owner finds it again under «Arkivert» on the start page, with the date it will be removed; before archiving,
 *      the teacher is told how many Canvas courses will show «Ikkje tilgjengeleg» until it is restored.
 * Spec: PROD-016, DOC-012
 * Invariants:
 *   - Dates are ISO 8601 strings in UTC; `removeAfter` is `archivedAt` plus 30 days, the earliest moment the hourly
 *     removal job removes it.
 *   - PRIVACY: the list names only the person's own activities, by ID and title; the count is a number, never a
 *     course name or a learner.
 * Collaborators: ./routes/archiveRoutes.ts, ./routes/archiveSchemaNames.ts,
 *   apps/server/src/http/api/contentArchiveRoutes.ts, apps/web.
 * Tests: packages/api-contract/test/archiveSchemas.test.ts, apps/server/test/http/api/archiveRoutes.int.test.ts
 */
import { z } from 'zod';

/** One archived activity of the person's own. */
export const archivedContentSchema = z.strictObject({
  id: z.uuid(),
  title: z.string(),
  /** When it was archived. */
  archivedAt: z.iso.datetime(),
  /** The earliest moment it is removed: 30 days after `archivedAt`. */
  removeAfter: z.iso.datetime(),
});
/** One archived activity. */
export type ArchivedContent = z.infer<typeof archivedContentSchema>;

/** `GET /api/archived-content` → 200: the person's own archived activities, the latest archived first. */
export const archivedContentListSchema = z.strictObject({ items: z.array(archivedContentSchema) });
/** The answer of `GET /api/archived-content`. */
export type ArchivedContentList = z.infer<typeof archivedContentListSchema>;

/**
 * `GET /api/content/:contentId/canvas-courses` → 200: in how many Canvas courses the activity has been opened. A lower
 * bound: a course where it is placed but not yet opened is not counted, so a page says «at least» (D-189).
 */
export const canvasCourseCountSchema = z.strictObject({ count: z.int().nonnegative() });
/** The answer of `GET /api/content/:contentId/canvas-courses`. */
export type CanvasCourseCount = z.infer<typeof canvasCourseCountSchema>;
