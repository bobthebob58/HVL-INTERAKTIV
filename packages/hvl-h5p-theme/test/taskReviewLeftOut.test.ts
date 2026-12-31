/**
 * Tests that «Ting å sjå på att» says «Alt var rett denne gongen.» (Everything was right this time) about a «Kolonne»
 * (Column) only when the score it sent covers every piece that has points. A Kolonne leaves out a piece that cannot
 * report a score, such as a video without a submit screen, so its own maximum is then above the maximum it sent. A
 * Kolonne whose maximum cannot be read, and every other type, is judged by the score as sent.
 *
 * Spec: PROD-019
 */
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { activityCompleted, openReviewDocument, taskAnswer } from './support/reviewDocument.js';

const ALL_RIGHT = 'Alt var rett denne gongen.';
const instanceOf = (machineName: string, getMaxScore?: () => unknown) => ({
  libraryInfo: { machineName, majorVersion: 1, minorVersion: 22 },
  ...(getMaxScore ? { getMaxScore } : {}),
});

/** What the list shows after one right task and the activity's own end of 1 out of 1, raised by `source`. */
async function shownAfterEnd(source: unknown, tasks = [taskAnswer('a', 1, 1, { question: 'Eitt' })]) {
  const page = openReviewDocument({ mainLibrary: 'H5P.Column 1.22' });
  for (const task of tasks) page.dispatch(task);
  page.dispatch(activityCompleted(1, 1), source);
  await page.settle();
  return { shown: page.shown(), said: page.announced() };
}

describe('[PROD-019] a score that leaves a piece out', () => {
  it('[PROD-019] a Kolonne with points in a piece it left out shows and says nothing', async () => {
    const after = await shownAfterEnd(instanceOf('H5P.Column', () => 2));
    expect(after).toEqual({ shown: null, said: '' });
  });

  it('[PROD-019] a wrong task is listed also then', async () => {
    const tasks = [taskAnswer('a', 1, 1), taskAnswer('v', 0, 1, { question: 'Spørsmålet i videoen' })];
    const { shown } = await shownAfterEnd(
      instanceOf('H5P.Column', () => 2),
      tasks,
    );
    expect(shown?.tasks.map(({ text }) => text)).toEqual(['Spørsmålet i videoen']);
  });

  it.each([
    ['a Kolonne that counted every piece', instanceOf('H5P.Column', () => 1)],
    ['a Kolonne without a maximum', instanceOf('H5P.Column')],
    [
      'a Kolonne whose maximum fails',
      instanceOf('H5P.Column', () => {
        throw new Error('no score yet');
      }),
    ],
    ['a Kolonne whose maximum is no number', instanceOf('H5P.Column', () => undefined)],
    ['another type', instanceOf('H5P.InteractiveBook', () => 2)],
    ['no instance', undefined],
  ])('[PROD-019] %s says that all was right', async (_what, source) => {
    const { shown, said } = await shownAfterEnd(source);
    expect(shown?.lines).toEqual([ALL_RIGHT]);
    expect(said).toBe(ALL_RIGHT);
  });
});
