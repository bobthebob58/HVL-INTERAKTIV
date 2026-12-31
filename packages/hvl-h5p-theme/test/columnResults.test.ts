/**
 * Tests which reports of its pieces a «Kolonne» counts (D-240), in a simulated player document (jsdom): the reports
 * about parts of a piece are kept from the Column and from no one else, and everything but the page's own Column runs
 * as H5P made it. The saved results are in ./columnResultsSaved.test.ts; the real libraries in Chromium:
 * apps/server/test/h5p/columnResults.browser.int.test.ts.
 *
 * Spec: LTI-012, H5P-009
 */
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { COLUMN_SCRIPT, openColumn } from './support/columnDocument.js';

const TASK = { id: 'task', max: 1 };
const SET = { id: 'set', max: 2 };

describe('[LTI-012] a «Kolonne» counts a piece when the piece itself has reported (D-240)', () => {
  it('[LTI-012] a set’s questions give no result, its own total gives one', async () => {
    // Arrange
    const page = openColumn({ pieces: [TASK, SET] });
    const [task, set] = page.pieces;
    // Act
    task?.report(1, 1);
    set?.report(1, 1, 'question 1');
    const afterOneQuestion = await page.sent();
    set?.report(0, 1, 'question 2');
    set?.report(1, 2);
    // Assert
    expect([afterOneQuestion, await page.sent()]).toEqual([[], ['2/3']]);
  });

  it('[LTI-012] without the script the first question gives a result: the fault this repairs', async () => {
    // Arrange
    const page = openColumn({ pieces: [TASK, SET], script: false });
    // Act
    page.pieces[0]?.report(1, 1);
    page.pieces[1]?.report(1, 1, 'question 1');
    // Assert
    expect(await page.sent()).toEqual(['2/2']);
  });

  it('[LTI-012] a set of one question is told by what the report is about, not by its maximum', async () => {
    // Arrange
    const page = openColumn({ pieces: [{ id: 'set', max: 1 }] });
    // Act: H5P's report of the question says right, the set's own total says wrong
    page.pieces[0]?.report(1, 1, 'question');
    page.pieces[0]?.report(0, 1);
    // Assert
    expect(await page.sent()).toEqual(['0/1']);
  });

  it('[LTI-012] a question without an ID of its own is a part too; a piece without an ID counts as H5P counts it', async () => {
    // Arrange
    const withId = openColumn({ pieces: [SET] });
    const withoutId = openColumn({ pieces: [{ max: 1 }] });
    // Act
    withId.pieces[0]?.report(1, 1, '');
    withoutId.pieces[0]?.report(1, 1, 'question');
    const parts = [await withId.sent(), await withoutId.sent()];
    withoutId.pieces[0]?.report(1, 1, '');
    // Assert
    expect(parts).toEqual([[], []]);
    expect(await withoutId.sent()).toEqual(['1/1']);
  });

  it('[H5P-009] only the Column is kept from the report: the event and every other listener are as H5P made them', () => {
    // Arrange
    const page = openColumn({ pieces: [SET] });
    const heard: unknown[] = [];
    page.pieces[0]?.on('xAPI', (event) => heard.push((event as { getScore(): unknown }).getScore()));
    // Act
    const event = page.pieces[0]?.report(1, 1, 'question 1');
    // Assert
    expect([heard, event?.getScore()]).toEqual([[1], 1]);
  });

  it('[LTI-012] a piece’s own report above its maximum is not counted; its next right one is', async () => {
    // Arrange
    const page = openColumn({ pieces: [TASK, SET] });
    page.pieces[0]?.report(0, 1);
    // Act: a set left between an answer and the next question counts that answer twice when it is opened again
    page.pieces[1]?.report(3, 2);
    const afterTooMuch = await page.sent();
    const saved = page.state().hvliTaskResults?.tasks;
    page.pieces[1]?.report(2, 2);
    // Assert
    expect([afterTooMuch, await page.sent()]).toEqual([[], ['2/3']]);
    expect(saved).toEqual({ 0: { id: 'task', raw: 0, max: 1 } });
  });

  it('[LTI-012] a report that names points and no maximum reaches the Column, as without the script', async () => {
    // Arrange
    const page = openColumn({ pieces: [TASK] });
    // Act
    page.pieces[0]?.report(1);
    // Assert
    expect(await page.sent()).toEqual(['1/0']);
  });

  it('[LTI-012] a report the script cannot read reaches the Column, and an unscored one changes nothing', async () => {
    // Arrange
    const page = openColumn({ pieces: [TASK] });
    const odd = {
      type: 'xAPI',
      getScore: () => 1,
      getMaxScore: () => 1,
      getVerifiedStatementValue: () => {
        throw new Error('no statement');
      },
    };
    // Act
    page.pieces[0]?.report(null);
    const afterUnscored = await page.sent();
    page.pieces[0]?.trigger(odd);
    // Assert
    expect([afterUnscored, await page.sent()]).toEqual([[], ['1/1']]);
  });
});

describe('[H5P-009] where the script leaves H5P alone (D-240)', () => {
  it.each([
    { where: 'a book', options: { library: 'H5P.InteractiveBook 1.15' } },
    { where: 'H5P’s editor', options: { editor: true } },
    { where: 'a Column inside another activity', options: { standalone: false } },
  ])(
    '[H5P-009] in $where nothing is kept from the pieces’ parent and nothing is saved',
    async ({ options }) => {
      // Arrange
      const page = openColumn({ pieces: [SET], ...options });
      // Act
      page.pieces[0]?.report(1, 1, 'question 1');
      // Assert
      expect(await page.sent()).toEqual(['1/1']);
      expect(page.state()).toEqual({ instances: [] });
    },
  );

  it('[H5P-009] what a piece makes and listens to itself is the piece’s own: all its reports reach it', async () => {
    // Arrange: the second piece listens to a piece inside it, as a video does
    const page = openColumn({ pieces: [TASK, { id: 'video', max: 1, inside: SET }] });
    const [task, video] = page.pieces;
    // Act
    video?.inside?.report(1, 1, 'question 1');
    task?.report(1, 1);
    // Assert: the inner reports are no results of the Column's, and nothing is saved for them
    expect(video?.heard).toEqual([1]);
    expect(await page.sent()).toEqual([]);
    expect(page.state().hvliTaskResults?.tasks).toEqual({ 0: { id: 'task', raw: 1, max: 1 } });
  });

  it('[H5P-009] is installed once per window, and a page without H5P gets no error', () => {
    // Arrange
    const page = openColumn({ pieces: [TASK] });
    const newRunnable = () =>
      (page.dom.window as unknown as { H5P: { newRunnable: unknown } }).H5P.newRunnable;
    const first = newRunnable();
    // Act
    page.dom.window.eval(COLUMN_SCRIPT);
    // Assert
    expect(newRunnable()).toBe(first);
    expect(() => page.dom.window.eval(`(() => { const window = {}; ${COLUMN_SCRIPT} })()`)).not.toThrow();
  });
});
