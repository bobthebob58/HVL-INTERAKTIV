/**
 * Tests the list «Ting å sjå på att» (D-200) on a Single Choice Set: the set shuffles a question's alternatives on
 * screen and its statement carries the score of the place chosen, not of the stored alternative, so the list judges
 * the question by the set's own record (./xapiSingleChoiceSet.js, D-151, D-209). Every other type, a page without
 * the correction and a set of another shape are judged by the statement as written.
 *
 * Spec: PROD-019, H5P-009
 */
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { CONTENT_ID } from './support/bridgeDocument.js';
import { activityCompleted, openReviewDocument, taskAnswer } from './support/reviewDocument.js';

const ALL_RIGHT = 'Alt var rett denne gongen.';
const SET_ID = '33333333-3333-4333-8333-333333333333';
const [SUM, COMPARE] = ['11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222'];
const QUESTIONS: Record<string, string> = {
  [SUM]: 'Kva er formativ vurdering?',
  [COMPARE]: 'Kven gjev framovermelding?',
};

/** A set whose right alternative (stored index 0) is shown second: `chosen` is each question's stored index. */
const setInstance = (chosen: readonly [number, number]) => ({
  libraryInfo: { machineName: 'H5P.SingleChoiceSet', majorVersion: 1, minorVersion: 11 },
  options: { choices: [{ subContentId: SUM }, { subContentId: COMPARE }] },
  // WHY: the place on screen: stored index 0 sits second, stored index 1 first.
  userResponses: chosen.map((index) => (index === 0 ? 1 : 0)),
  userAnswerIndex: [...chosen],
});

/** The set's statement for one question, scored by the place on screen as the library writes it. */
const setAnswer = (id: string, writtenRaw: number) =>
  taskAnswer(id, writtenRaw, 1, {
    question: `<p>${QUESTIONS[id]}</p>`,
    parent: `${CONTENT_ID}?subContentId=${SET_ID}`,
  });

/** Plays the set's two questions from `source`, then the activity's end with the set's own total. */
async function playSet(source: unknown, written: readonly [number, number], options = {}) {
  const page = openReviewDocument(options);
  page.dispatch(setAnswer(SUM, written[0]), source);
  page.dispatch(setAnswer(COMPARE, written[1]), source);
  page.dispatch(activityCompleted(), source);
  await page.settle();
  return page;
}

const listed = (page: Awaited<ReturnType<typeof playSet>>) => page.shown()?.tasks.map((task) => task.text);

describe('[PROD-019] a Single Choice Set’s question in the list is judged by the set’s own record (D-209)', () => {
  it('[PROD-019] a wrong stored alternative is listed although the statement says full, a right one is not', async () => {
    // Arrange: first question wrong (stored 1, shown first, so written as right); second right (stored 0, shown
    // second, so written as wrong)
    const set = setInstance([1, 0]);
    // Act
    const page = await playSet(set, [1, 0]);
    // Assert
    expect(listed(page)).toEqual([QUESTIONS[SUM]]);
  });

  it('[PROD-019] every stored alternative right shows the one line, although each statement says 0', async () => {
    // Act
    const page = await playSet(setInstance([0, 0]), [0, 0]);
    // Assert
    expect(page.shown()).toEqual({ heading: 'Ting å sjå på att', lines: [ALL_RIGHT], tasks: [] });
  });

  it('[PROD-019] a statement another type raised is judged by the score in the statement', async () => {
    // Arrange
    const other = { ...setInstance([0, 0]), libraryInfo: { machineName: 'H5P.MultiChoice' } };
    // Act
    const pages = [await playSet(other, [1, 0]), await playSet(undefined, [1, 0])];
    // Assert
    expect(pages.map(listed)).toEqual([[QUESTIONS[COMPARE]], [QUESTIONS[COMPARE]]]);
  });

  it('[PROD-019] without the correction, or with a set of another shape, the statement decides and nothing throws', async () => {
    // Arrange
    const throwing = {
      get libraryInfo(): never {
        throw new Error('no record');
      },
    };
    const shapes = [
      { libraryInfo: { machineName: 'H5P.SingleChoiceSet' }, options: {} },
      throwing,
      null,
      'set',
    ];
    // Act
    const pages = [await playSet(setInstance([0, 0]), [1, 0], { correction: false })];
    for (const shape of shapes) pages.push(await playSet(shape, [1, 0]));
    const broken = openReviewDocument({ correction: false });
    Object.defineProperty(broken.dom.window, 'hvliXapiSingleChoiceSet', {
      value: {
        result: () => {
          throw new Error('broken');
        },
      },
    });
    broken.dispatch(setAnswer(SUM, 1), setInstance([1, 0]));
    broken.dispatch(setAnswer(COMPARE, 0), setInstance([1, 0]));
    broken.dispatch(activityCompleted());
    await broken.settle();
    // Assert
    for (const page of [...pages, broken]) expect(listed(page)).toEqual([QUESTIONS[COMPARE]]);
  });
});
