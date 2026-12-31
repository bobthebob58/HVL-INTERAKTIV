/**
 * noScoreActivities — finds, among the activities the Deep Linking picker lists, those that can never send Canvas a
 * score, and why, so the picker can tell the teacher before a graded placement makes a gradebook column that stays
 * empty.
 *
 * Why: for such an activity no `GradeSyncJob` is ever written (LTI-012, D-104), so an `assignment_selection`
 *      placement gives Canvas an assignment whose column never gets points. The picker says so, in nn, nb and en
 *      (D-115). The rule itself is ../../h5p/scores/noScoreReason.ts, which Insight asks too; this file reads what the
 *      rule needs from the database.
 * Spec: LTI-012, LTI-013, LTI-005
 * Invariants:
 *   - Params are read only for the types whose settings decide (`READ_PARAMS`), and only those settings leave the
 *     database (`decidingSettings`), in the same shape, so the rule answers as it would on the whole params of any
 *     activity H5P has stored.
 *   - Of a Column's pieces come back only the different ones, each as its library and its deciding settings, so a long
 *     Column costs no more than the number of different settings in it.
 * Collaborators: ./deepLinkActivities.ts (adds the reason to the picker's list), ../../h5p/scores/noScoreReason.ts,
 *   ../../h5p/scores/coursePresentationScore.ts (the text field's name), ../pages/deepLinkPickerList.ts (shows it),
 *   ../../i18n/locales/*.json (`deepLinkGrading.noScore`).
 * Tests: apps/server/test/lti/deepLinking/noScoreNotice.int.test.ts,
 *   apps/server/test/lti/deepLinking/noScoreColumns.int.test.ts,
 *   apps/server/test/lti/deepLinking/noScoreActivities.test.ts
 */
import { TEXT_AREA } from '../../h5p/scores/coursePresentationScore.js';
import { noScoreReasonOf, type NoScoreReason } from '../../h5p/scores/noScoreReason.js';
import type { Database } from '../../infra/prismaClient.js';

const IMAGE_HOTSPOTS = 'H5P.ImageHotspots';
/** The types whose params decide, read in one query. */
const READ_PARAMS: readonly string[] = [
  'H5P.InteractiveVideo',
  'H5P.BranchingScenario',
  'H5P.CoursePresentation',
  'H5P.Column',
];
/** A presentation's slide-element libraries that name the exportable text field (SQL/JSON path, lax mode). */
const TEXT_AREA_PATH = `lax $.presentation.slides[*].elements[*].action.library ? (@ starts with "${TEXT_AREA}")`;
/** The pieces of a Column. */
const PIECES_PATH = 'lax $.content[*].content';
/** The first submit screen of a video in a Column; strict mode, so that a value that is no list has none. */
const FIRST_SUBMIT_SCREEN = 'strict $.params.interactiveVideo.assets.endscreens[0]';

/**
 * Finds the listed activities that can never send Canvas a score.
 * @param db - The database.
 * @param activities - The picker's activities: ID and main library.
 * @returns The reason per activity ID, for those that send no score.
 * @spec LTI-012
 */
export async function noScoreReasons(
  db: Database,
  activities: readonly { readonly id: string; readonly mainLibrary: string }[],
): Promise<ReadonlyMap<string, NoScoreReason>> {
  const reasons = new Map<string, NoScoreReason>();
  const withParams: string[] = [];
  for (const { id, mainLibrary } of activities) {
    if (mainLibrary === IMAGE_HOTSPOTS) reasons.set(id, 'noStatements');
    if (READ_PARAMS.includes(mainLibrary)) withParams.push(id);
  }
  if (withParams.length === 0) return reasons;
  for (const row of await decidingSettings(db, withParams)) {
    const reason = noScoreReasonOf(row.mainLibrary, row.params);
    if (reason) reasons.set(row.id, reason);
  }
  return reasons;
}

/**
 * The rows' params cut down in the database to the paths `noScoreReasonOf` reads, in the same shape.
 * WHY: a presentation, a video or a Column can hold megabytes of text (D-126 allows 4 million characters), and the
 *      picker lists up to 200 activities, so only the deciding settings leave the database. Of a presentation's slide
 *      elements only those whose `action.library` names the exportable text field come back, as their library. Of a
 *      Column's pieces, equal ones come back once, and a video's submit screens as a list of one or none.
 */
const decidingSettings = (db: Database, ids: readonly string[]) =>
  db.$queryRaw<{ id: string; mainLibrary: string; params: unknown }[]>`
    SELECT id::text AS id, "mainLibrary", jsonb_build_object(
      'interactiveVideo', jsonb_build_object('assets', jsonb_build_object(
        'endscreens', params #> '{interactiveVideo,assets,endscreens}')),
      'branchingScenario', jsonb_build_object('scoringOptionGroup', jsonb_build_object(
        'scoringOption', params #> '{branchingScenario,scoringOptionGroup,scoringOption}')),
      'override', params -> 'override',
      'presentation', jsonb_build_object('slides', jsonb_build_array(jsonb_build_object('elements', (
        SELECT coalesce(jsonb_agg(jsonb_build_object('action', jsonb_build_object('library', library))), '[]')
        FROM jsonb_array_elements(jsonb_path_query_array(params, ${TEXT_AREA_PATH}::jsonpath)) AS library)))),
      'content', (
        SELECT coalesce(jsonb_agg(DISTINCT jsonb_build_object('content', jsonb_strip_nulls(jsonb_build_object(
          'library', piece -> 'library',
          'params', jsonb_build_object(
            'override', jsonb_build_object(
              'activeSurface', piece #> '{params,override,activeSurface}',
              'hideSummarySlide', piece #> '{params,override,hideSummarySlide}'),
            'interactiveVideo', jsonb_build_object('assets', jsonb_build_object('endscreens',
              CASE WHEN jsonb_path_exists(piece, ${FIRST_SUBMIT_SCREEN}::jsonpath, '{}', true)
                THEN '[{}]'::jsonb END))))))), '[]')
        FROM jsonb_array_elements(jsonb_path_query_array(params, ${PIECES_PATH}::jsonpath)) AS piece)
    ) AS params
    FROM "H5PContent" WHERE id = ANY(${ids}::uuid[])`;
