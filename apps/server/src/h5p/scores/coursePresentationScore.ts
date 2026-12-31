/**
 * coursePresentationScore — whether a «Kurspresentasjon» (`H5P.CoursePresentation`) can send its score from the
 * summary slide, where H5P sends its root `completed`, so the Canvas picker and «Innsikt» (Insight) can say when it
 * cannot (D-205).
 *
 * Why: H5P sends a presentation's score only from its summary slide. «Skjul samandrag» (Hide summary
 *      slide) removes that slide unless a «Tekstfelt som kan eksporterast» (Exportable text area) brings it
 *      back, and in active-surface mode the summary slide never sends a score, even when a
 *      «Gå til lysbilete» (Go to slide) link reaches it. The rule follows the pinned library's own code,
 *      and the probe in apps/server/test/h5p/coursePresentationSummary.browser.int.test.ts shows the player
 *      behaving so.
 * Spec: LTI-012
 * Invariants:
 *   - Active surface is checked first: with it set, the presentation sends no score whatever else is set.
 *   - «Skjul samandrag» alone never decides: a slide element whose `action.library` is H5P.ExportableTextArea keeps
 *     the summary slide (H5P's `hasAnswerElements`).
 *   - Each setting counts when set, as H5P reads it (`!!override.activeSurface`); only `override` and
 *     `presentation.slides[].elements[].action.library` are read.
 * Collaborators: ./noScoreReason.ts (a presentation as the activity), ./columnScore.ts (one inside a «Kolonne»),
 *   ../../lti/deepLinking/noScoreActivities.ts (reads the same settings in the database).
 * Tests: apps/server/test/lti/deepLinking/noScoreActivities.test.ts,
 *   apps/server/test/h5p/coursePresentationSummary.browser.int.test.ts
 */

/** Why a Course Presentation sends Canvas no score (D-205). */
export type CoursePresentationNoScore = 'activeSurface' | 'summaryHidden';

/** The one piece whose instance exports answers, which makes H5P build the summary slide (D-205). */
export const TEXT_AREA = 'H5P.ExportableTextArea ';

const isObject = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const listOf = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : []);

/** Whether a slide holds a «Tekstfelt som kan eksporterast» as one of its elements. */
function hasTextArea(params: Readonly<Record<string, unknown>>): boolean {
  const presentation = params.presentation;
  const slides = isObject(presentation) ? listOf(presentation.slides) : [];
  return slides.some((slide) =>
    listOf(isObject(slide) ? slide.elements : undefined).some((element) => {
      const action = isObject(element) ? element.action : undefined;
      const library = isObject(action) ? action.library : undefined;
      return typeof library === 'string' && library.startsWith(TEXT_AREA);
    }),
  );
}

/**
 * Tells whether, and why, a Course Presentation can never send Canvas a score (D-205).
 * @param params - The presentation's content parameters (`H5PContent.params`).
 * @returns The reason, or undefined for a presentation that can reach its summary slide.
 * @example
 * coursePresentationNoScore({ override: { hideSummarySlide: true } }); // 'summaryHidden'
 * @spec LTI-012
 */
export function coursePresentationNoScore(params: unknown): CoursePresentationNoScore | undefined {
  if (!isObject(params) || !isObject(params.override)) return undefined;
  // UPSTREAM: https://github.com/h5p/h5p-course-presentation/blob/369d140c741fab528604237380c34ec1fe8f121a/src/scripts/cp.js#L115-L116
  // reads both settings with `!!`, so any set value counts.
  // UPSTREAM: https://github.com/h5p/h5p-course-presentation/blob/369d140c741fab528604237380c34ec1fe8f121a/src/scripts/cp.js#L444-L456
  // makes the summary slide's object, the only path to `triggerXAPICompleted`, only outside active-surface mode.
  if (params.override.activeSurface) return 'activeSurface';
  if (params.override.hideSummarySlide && !hasTextArea(params)) return 'summaryHidden';
  return undefined;
}
