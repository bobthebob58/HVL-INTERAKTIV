/**
 * Tests that a Summary's saved answers are restored for every group of statements (D-240), in a simulated player
 * document (jsdom) with a stand-in for the parts of H5P.Summary 1.10 the script wraps. The real library in Chromium:
 * apps/server/test/h5p/summaryRestore.browser.int.test.ts.
 *
 * Spec: LTI-012, H5P-005, H5P-009
 */
// @vitest-environment node
import { readFileSync } from 'node:fs';
import { JSDOM, VirtualConsole } from 'jsdom';
import { describe, expect, it } from 'vitest';

const SCRIPT = readFileSync(new URL('../src/summaryRestore.js', import.meta.url), 'utf8');

/**
 * H5P Core's `newRunnable`, which copies a library's prototype for each instance, and H5P.Summary's record: every
 * group has as many statements as `sizes` says, numbered on through the groups; the first of each is right.
 */
const H5P_STAND_INS = `
  function Summary(sizes, state) {
    Object.assign(this, { sizes, answers: state.answers, progress: state.progress, userResponses: [], dataBitMap: [] });
  }
  Summary.prototype = {
    createQuestion() {
      let id = 0;
      this.sizes.forEach((size, group) => {
        this.dataBitMap[group] = [];
        for (let place = 0; place < size; place += 1, id += 1) {
          this.dataBitMap[group][id] = place;
          if (this.answers[group] && this.answers[group].includes(id)) this.storeUserResponse(group, place);
        }
        if (group < this.progress) this.storeUserResponse(group, 0);
      });
      return 'drawn';
    },
    storeUserResponse(group, id) {
      (this.userResponses[group] = this.userResponses[group] || []).push(this.dataBitMap[group][id]);
    },
  };
  window.H5P = {
    newRunnable(sizes, state) {
      window.H5P.Summary = Summary;
      Summary.prototype = Object.assign({}, Summary.prototype);
      return new Summary(sizes, state);
    },
  };
`;

interface SimulatedSummary {
  createQuestion(): string;
  storeUserResponse(group: number, id: number): void;
  readonly userResponses: (number | null | undefined)[][];
}

/** A page with the stand-ins; `run` runs the script in it. */
function openPage(options: { editor?: boolean; script?: boolean } = {}) {
  const dom = new JSDOM('<!doctype html>', {
    runScripts: 'outside-only',
    virtualConsole: new VirtualConsole(),
  });
  if (options.editor) (dom.window as unknown as Record<string, unknown>).H5PEditor = {};
  dom.window.eval(H5P_STAND_INS);
  // WHY: in the player the library is on the page before the first piece is made.
  dom.window.eval('window.H5P.newRunnable([], { answers: [], progress: 0 })');
  if (options.script !== false) dom.window.eval(SCRIPT);
  const { H5P } = dom.window as unknown as {
    H5P: { newRunnable(sizes: number[], state: object): SimulatedSummary };
  };
  return {
    dom,
    newRunnable: () => H5P.newRunnable,
    open: (sizes: number[], state: object) => H5P.newRunnable(sizes, state),
  };
}
/** Three groups of three, done: right, wrong at the first try (statement 4) and then right, right. */
const DONE = { answers: [null, [4]], progress: 3 };

describe('[LTI-012] a Summary opened again keeps every group’s answer (D-240)', () => {
  it('[LTI-012][H5P-005] each group’s record says which places were chosen', () => {
    // Arrange
    const summary = openPage().open([3, 3, 3], DONE);
    // Act
    const drawn = summary.createQuestion();
    // Assert: group 2's statement 4 is the second of its group
    expect([drawn, summary.userResponses]).toEqual(['drawn', [[0], [1, 0], [0]]]);
  });

  it('[LTI-012] groups of other sizes: a wrong answer never becomes another group’s right one', () => {
    // Arrange: without the script place 2 of the second group is read as statement 2, which is its right one
    const state = { answers: [null, [4]], progress: 1 };
    const [with_, without] = [openPage(), openPage({ script: false })].map((p) => p.open([2, 3], state));
    // Act
    with_?.createQuestion();
    without?.createQuestion();
    // Assert
    expect([with_?.userResponses[1], without?.userResponses[1]]).toEqual([[2], [0]]);
  });

  it('[H5P-009] a learner’s click afterwards goes through H5P’s own function', () => {
    // Arrange
    const summary = openPage().open([3, 3, 3], { answers: [], progress: 2 });
    summary.createQuestion();
    // Act: statement 7 is the second of the third group
    summary.storeUserResponse(2, 7);
    // Assert
    expect(summary.userResponses).toEqual([[0], [0], [1]]);
  });

  it('[H5P-009] a later piece on the same page, whose prototype Core has copied, is wrapped once', () => {
    // Arrange
    const page = openPage();
    const newRunnable = page.newRunnable();
    const { createQuestion, storeUserResponse } = page.open([1], { answers: [], progress: 0 });
    // Act
    page.dom.window.eval(SCRIPT);
    const later = page.open([3, 3, 3], DONE);
    later.createQuestion();
    // Assert
    expect(page.newRunnable()).toBe(newRunnable);
    expect(later.createQuestion).toBe(createQuestion);
    expect(later.storeUserResponse).toBe(storeUserResponse);
    expect(later.userResponses).toEqual([[0], [1, 0], [0]]);
  });

  it('[H5P-009] in H5P’s editor, and on a page without H5P, nothing is changed', () => {
    // Arrange
    const page = openPage({ editor: true });
    const summary = page.open([3, 3, 3], DONE);
    // Act
    summary.createQuestion();
    // Assert
    expect(summary.userResponses[2]).toEqual([undefined]);
    expect(() => page.dom.window.eval(`(() => { const window = {}; ${SCRIPT} })()`)).not.toThrow();
  });
});
