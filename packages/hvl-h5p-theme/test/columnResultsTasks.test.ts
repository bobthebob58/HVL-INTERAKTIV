/**
 * Tests what src/columnResults.js answers when it is asked what a «Kolonne» waits for (D-243), in a simulated player
 * document (jsdom): which pieces it counts, and whether each has reported.
 *
 * Spec: PROD-020, LTI-012, H5P-005
 */
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { openColumn, type ColumnOptions, type ColumnState } from './support/columnDocument.js';

const A = { id: 'a', max: 1 };
const B = { id: 'b', max: 2 };
const VERSION = 3;
const savedB = (report: object, version = VERSION) =>
  ({ hvliTaskResults: { version, tasks: { 1: report } } }) as unknown as ColumnState;

/** The Kolonne with the question the script answers, and whether each piece has reported, in the pieces' order. */
function open(options: ColumnOptions) {
  const page = openColumn(options);
  const api = (page.dom.window as unknown as { hvliColumnResults?: { tasks(): { reported: boolean }[] } })
    .hvliColumnResults;
  return { page, api, reported: () => api?.tasks().map((task) => task.reported) };
}

describe('[PROD-020] what a «Kolonne» waits for (D-243)', () => {
  it('[PROD-020] each piece waits until it has reported for itself; a part of it, or too many points, change nothing', () => {
    // Arrange
    const { page, reported } = open({ pieces: [A, B] });
    const seen = [reported()];
    // Act
    page.pieces[1]?.report(1, 1, 'question 1');
    page.pieces[1]?.report(3, 2);
    seen.push(reported());
    page.pieces[1]?.report(1, 2);
    seen.push(reported());
    // Assert
    expect(seen).toEqual([
      [false, false],
      [false, false],
      [false, true],
    ]);
  });

  it('[PROD-020] a piece that reported in an earlier visit has reported, before any new answer', () => {
    // Act
    const { reported } = open({ pieces: [A, B], state: savedB({ id: 'b', raw: 1, max: 2 }) });
    // Assert
    expect(reported()).toEqual([false, true]);
  });

  it('[PROD-020] a saved report counts from when the piece gives its maximum', () => {
    // Arrange: a video counts its end summary only when its clip has loaded
    const { page, reported } = open({
      pieces: [A, { id: 'b', max: 1 }],
      state: savedB({ id: 'b', raw: 1, max: 2 }),
    });
    const before = reported();
    // Act
    page.pieces[1]!.max = 2;
    // Assert
    expect([before, reported()]).toEqual([
      [false, false],
      [false, true],
    ]);
  });

  it.each([
    ['another version', savedB({ id: 'b', raw: 1, max: 2 }, VERSION - 1)],
    ['another piece in the place', savedB({ id: 'z', raw: 1, max: 2 })],
    ['points that are no number', savedB({ id: 'b', raw: '1', max: 2 })],
  ])('[PROD-020] a piece whose saved report is for %s waits', (_what, state) => {
    expect(open({ pieces: [A, B], state }).reported()).toEqual([false, false]);
  });

  it('[PROD-020] the answer is a new, frozen list each time, so a reader cannot change what is counted', () => {
    // Arrange
    const { page, api, reported } = open({ pieces: [A, B] });
    const list = api?.tasks() ?? [];
    // Act
    list.length = 0;
    // Assert
    expect(reported()).toEqual([false, false]);
    expect([Object.isFrozen(api), Object.isFrozen(api?.tasks()[0])]).toEqual([true, true]);
    expect(Object.keys(api?.tasks()[0] ?? {})).toEqual(['piece', 'reported']);
    expect((api?.tasks()[1] as unknown as { piece: unknown }).piece).toBe(page.pieces[1]);
  });

  it.each([
    ['another main type', { library: 'H5P.InteractiveBook 1.11' }],
    ['a Kolonne inside another activity', { standalone: false }],
  ])('[PROD-020] %s gives an empty answer', (_what, options) => {
    expect(open({ pieces: [A, B], ...options }).reported()).toEqual([]);
  });

  it('[PROD-020] H5P’s editor gets no answer at all', () => {
    expect(open({ pieces: [A, B], editor: true }).api).toBeUndefined();
  });
});
