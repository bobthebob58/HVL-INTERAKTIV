/**
 * Tests what a «Kolonne» saves about its finished tasks and when it uses it after a break (D-240), in a simulated
 * player document (jsdom). The real libraries with the service's saved state, in Chromium:
 * apps/server/test/h5p/columnResultsResumed.browser.int.test.ts.
 *
 * Spec: LTI-012, H5P-005, DATA-012
 */
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { openColumn, type ColumnState } from './support/columnDocument.js';

const [A, B, C] = [
  { id: 'a', max: 1 },
  { id: 'b', max: 2 },
  { id: 'c', max: 1 },
];
const VERSION = 3;
const saved = (tasks: object, version: unknown = VERSION) =>
  ({ hvliTaskResults: { version, tasks } }) as unknown as ColumnState;

describe('[H5P-005] what a «Kolonne» saves about its finished tasks (D-240)', () => {
  it('[H5P-005] the last report of each finished piece, with its place, ID and the version, and nothing else', () => {
    // Arrange
    const page = openColumn({ pieces: [A, B, C] });
    // Act
    page.pieces[0]?.report(0, 1);
    page.pieces[0]?.report(1, 1);
    page.pieces[1]?.report(1, 1, 'question 1');
    // Assert
    expect(page.state()).toEqual({
      instances: [],
      hvliTaskResults: { version: VERSION, tasks: { 0: { id: 'a', raw: 1, max: 1 } } },
    });
  });

  it('[H5P-005] a visit in which nothing is finished keeps the results saved before it', () => {
    // Arrange
    const state = saved({ 0: { id: 'a', raw: 1, max: 1 } });
    // Act: H5P saves the state now and then, also when nothing is answered
    const page = openColumn({ pieces: [A, B], state });
    // Assert
    expect(page.state().hvliTaskResults).toEqual(state.hvliTaskResults);
  });

  it('[H5P-005] a page that names no version saves nothing and uses nothing', async () => {
    // Arrange
    const state = saved({ 0: { id: 'a', raw: 1, max: 1 } });
    const page = openColumn({ pieces: [A, C], state, version: null });
    // Act
    page.pieces[1]?.report(1, 1);
    // Assert
    expect(await page.sent()).toEqual([]);
    expect(openColumn({ pieces: [A], version: null }).state()).toEqual({ instances: [] });
  });
});

describe('[LTI-012] when a «Kolonne» uses the saved results (D-240)', () => {
  it('[LTI-012] tasks done in three visits give one result, in the third', async () => {
    // Arrange
    const first = openColumn({ pieces: [A, B, C] });
    first.pieces[0]?.report(1, 1);
    const second = openColumn({ pieces: [A, B, C], state: first.state() });
    second.pieces[2]?.report(0, 1);
    // Act
    const third = openColumn({ pieces: [A, B, C], state: second.state() });
    third.pieces[1]?.report(2, 2);
    // Assert
    expect([await first.sent(), await second.sent(), await third.sent()]).toEqual([[], [], ['3/4']]);
  });

  it('[LTI-012] opening a finished activity sends nothing, also when a piece repeats its result as it opens', async () => {
    // Arrange
    const state = saved({ 0: { id: 'a', raw: 1, max: 1 }, 1: { id: 'b', raw: 1, max: 2 } });
    const beforeInitialized = (pieces: { report(raw: number, max: number): unknown }[]) =>
      void pieces[1]?.report(1, 2);
    // Act
    const page = openColumn({ pieces: [A, B], state, beforeInitialized });
    const onOpening = await page.sent();
    page.pieces[1]?.report(2, 2);
    // Assert: the piece that repeated its result was in the Column already, and the score is still sent once
    expect([onOpening, await page.sent()]).toEqual([[], ['3/3']]);
  });

  it('[LTI-012] a question of a set does not hand the saved results over; the set’s own total does', async () => {
    // Arrange
    const state = saved({ 0: { id: 'a', raw: 1, max: 1 }, 1: { id: 'b', raw: 1, max: 2 } });
    const page = openColumn({ pieces: [A, B], state });
    // Act: the finished set is taken again
    page.pieces[1]?.report(1, 1, 'question 1');
    const afterOneQuestion = await page.sent();
    page.pieces[1]?.report(2, 2);
    // Assert
    expect([afterOneQuestion, await page.sent()]).toEqual([[], ['3/3']]);
  });

  it.each([
    ['another version', saved({ 0: { id: 'a', raw: 1, max: 1 } }, VERSION - 1)],
    ['a version as text', saved({ 0: { id: 'a', raw: 1, max: 1 } }, String(VERSION))],
    ['another piece in the place', saved({ 0: { id: 'z', raw: 1, max: 1 } })],
    ['no ID', saved({ 0: { raw: 1, max: 1 } })],
    ['another maximum than the piece’s own', saved({ 0: { id: 'a', raw: 1, max: 2 } })],
    ['more points than the maximum', saved({ 0: { id: 'a', raw: 2, max: 1 } })],
    ['points below 0', saved({ 0: { id: 'a', raw: -1, max: 1 } })],
    ['points that are no number', saved({ 0: { id: 'a', raw: '1', max: 1 } })],
    ['no points', saved({ 0: { id: 'a', raw: null, max: 1 } })],
    ['no tasks', saved(null as unknown as object)],
    ['a list that is a text', { hvliTaskResults: 'x' } as unknown as ColumnState],
  ])('[LTI-012] a saved result with %s is ignored', async (_what, state) => {
    // Act
    const page = openColumn({ pieces: [A, C], state });
    page.pieces[1]?.report(1, 1);
    const withoutIt = await page.sent();
    page.pieces[0]?.report(0, 1);
    // Assert: the Column waits for the piece, as without a saved result
    expect([withoutIt, await page.sent()]).toEqual([[], ['1/2']]);
  });

  it('[LTI-012] a maximum of 0 is never used', async () => {
    // Arrange
    const state = saved({ 0: { id: 'a', raw: 0, max: 0 } });
    // Act
    const page = openColumn({ pieces: [{ id: 'a', max: 0 }, C], state });
    page.pieces[1]?.report(1, 1);
    // Assert
    expect(await page.sent()).toEqual([]);
  });

  it('[LTI-012] a finished video that loads after the new report is handed over when it has loaded, once', async () => {
    // Arrange: a video counts its end summary only when it has loaded
    const page = openColumn({ pieces: [A, B], state: saved({ 1: { id: 'b', raw: 1, max: 2 } }) });
    const video = page.pieces[1];
    if (video) video.max = 1;
    // Act: H5P's pieces raise `resize` often; the video's comes when it has added the summary
    video?.trigger({ type: 'resize' });
    page.pieces[0]?.report(0, 1);
    video?.trigger({ type: 'resize' });
    const early = await page.sent();
    if (video) video.max = 2;
    video?.trigger({ type: 'resize' });
    video?.trigger({ type: 'resize' });
    // Assert
    expect([early, await page.sent()]).toEqual([[], ['1/3']]);
  });

  it('[LTI-012] pieces that change size as a finished activity opens send nothing', async () => {
    // Arrange
    const state = saved({ 0: { id: 'a', raw: 1, max: 1 }, 1: { id: 'b', raw: 1, max: 2 } });
    // Act
    const page = openColumn({ pieces: [A, B], state });
    page.pieces.forEach((piece) => piece.trigger({ type: 'resize' }));
    // Assert
    expect(await page.sent()).toEqual([]);
  });

  it('[H5P-005] an older version’s results are replaced when the state is saved again', () => {
    // Arrange
    const state = saved({ 0: { id: 'a', raw: 1, max: 1 } }, VERSION - 1);
    // Act
    const page = openColumn({ pieces: [A, C], state });
    page.pieces[1]?.report(1, 1);
    // Assert
    expect(page.state().hvliTaskResults).toEqual({
      version: VERSION,
      tasks: { 1: { id: 'c', raw: 1, max: 1 } },
    });
  });
});
