/**
 * activityPatternId — the ID of the pattern an activity was made from, read on its own.
 *
 * Why: Canvas's **Rediger** shows the pattern's guidance beside the editor (PED-012, D-202), but a Canvas login may
 *      not read the activity's learning design (`GET /api/content/:id/learning-design` is for portal sign-ins). The
 *      chrome page's launch therefore names the pattern for an editor (../../lti/play/appLaunchRoutes.ts).
 * Spec: PED-012, PED-030
 * Invariants:
 *   - Selects `patternId` alone: never the rationale, the course code, the outcomes, the minutes or the purpose.
 *   - Nothing here checks permissions or the ID's form; the caller reads it only for someone who may edit, and
 *     passes on only a value in the pattern-ID form.
 * Collaborators: ../../lti/play/appLaunchReads.ts, ./learnerInfoFields.ts (the learner's fields, read apart).
 * Tests: apps/server/test/lti/appLaunchPattern.int.test.ts,
 *   apps/server/test/lti/appLaunchLearnerInfoWiring.int.test.ts
 */
import type { Database } from '../../infra/prismaClient.js';

/**
 * Reads the pattern an activity was made from.
 * @param db - The database.
 * @param contentId - The canonical activity ID.
 * @returns The stored pattern ID, or undefined when the activity has none.
 * @spec PED-012
 */
export async function readActivityPatternId(db: Database, contentId: string): Promise<string | undefined> {
  const row = await db.learningDesignMetadata.findUnique({
    where: { contentId },
    select: { patternId: true },
  });
  return row?.patternId ?? undefined;
}
