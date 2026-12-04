/**
 * appLaunchReads — the lookups the chrome page's launch route makes about its activity: the title, its own language,
 * what learners see before they start, and the pattern it was made from.
 *
 * Why: ./appLaunchRoutes.ts takes each lookup as a dependency, so its tests can stub them; this module builds the real
 *      ones from the database and H5P's content storage in one place, so ../ltiRoutes.ts stays one call.
 * Spec: LTI-006, UD-010, PED-032, PED-012
 * Invariants:
 *   - Each lookup reads one thing; the route decides who gets what and when (after the View check; the pattern for
 *     an editor only, D-202).
 * Collaborators: ./appLaunchRoutes.ts, ../ltiRoutes.ts, ../../validation/activityLanguage.ts,
 *   ../../learningDesign/metadata/learnerInfoFields.ts, ../../learningDesign/metadata/activityPatternId.ts.
 * Tests: apps/server/test/lti/appLaunchLearnerInfoWiring.int.test.ts, apps/server/e2e/pickerCreateNew.e2e.test.ts
 */
import type { IContentStorage } from '@lumieducation/h5p-server';
import type { Database } from '../../infra/prismaClient.js';
import { readActivityPatternId } from '../../learningDesign/metadata/activityPatternId.js';
import { readLearnerInfo } from '../../learningDesign/metadata/learnerInfoFields.js';
import { activityLanguage } from '../../validation/activityLanguage.js';
import type { AppLaunchDeps } from './appLaunchRoutes.js';

/** The lookups of the launch route. */
export type AppLaunchReads = Pick<AppLaunchDeps, 'titleOf' | 'languageOf' | 'learnerInfoOf' | 'patternIdOf'>;

/**
 * Builds the launch route's lookups.
 * @param db - The database.
 * @param contentStorage - H5P's content storage, for the activity's metadata.
 * @returns The title, language, learner-info and pattern lookups.
 */
export function appLaunchReads(db: Database, contentStorage: IContentStorage): AppLaunchReads {
  return {
    titleOf: async (id) =>
      (await db.h5PContent.findUnique({ where: { id }, select: { title: true } }))?.title ?? '',
    languageOf: async (id) => activityLanguage(await contentStorage.getMetadata(id)),
    learnerInfoOf: (id) => readLearnerInfo(db, id),
    patternIdOf: (id) => readActivityPatternId(db, id),
  };
}
