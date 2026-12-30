/**
 * Tests for the script that keeps each choice of next step with its alternative in a branching question of H5P's
 * editor (src/editorBranchingChoices.js), on a stand-in with H5P's own faults in a simulated document (jsdom): a choice
 * made after a removal or a move is stored on its own alternative and drawn once, an earlier choice stays, an emptied
 * question takes choices again and loses none when it is opened again, other lists are left alone, and an H5P that has
 * repaired this itself still works. Real H5P in Chromium: apps/server/test/h5p/editorBranchingChoices.browser.int.test.ts.
 *
 * Spec: H5P-009
 */
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { openBranchingQuestion } from './support/branchingQuestionDocument.js';
import { codeOf, repairScript } from './support/repairDocument.js';

const SCRIPT = repairScript('editorBranchingChoices.js');

describe('[H5P-009] the script that keeps a choice of next step with its alternative', () => {
  it('[H5P-009] the stand-in has H5P’s fault: without the script, a choice lands on another alternative', () => {
    // Arrange
    const { run, choose, stored } = openBranchingQuestion('');
    // Act
    run('list.moveItem(0, 1)');
    choose('A', 3);
    // Assert
    expect(stored()).toBe('B→3 A→-1 C→-1 D→-1');
  });

  it.each([
    ['after the second is removed', 'list.removeItem(1)', 'A→0 C→2 D→3'],
    ['after the first is moved down', 'list.moveItem(0, 1)', 'B→-1 A→0 C→2 D→3'],
    ['after the last is moved to the top', 'list.moveItem(3, 0)', 'D→3 A→0 B→-1 C→2'],
  ])(
    '[H5P-009] stores a choice on its own alternative %s, and keeps an earlier one',
    (_when, change, after) => {
      // Arrange
      const { run, choose, stored, drawn } = openBranchingQuestion(SCRIPT);
      choose('A', 0);
      // Act
      run(change);
      const shown = drawn();
      choose('C', 2);
      choose('D', 3);
      // Assert: the earlier choice is shown, and each alternative is drawn once
      expect(shown).toBe(after.replace('C→2', 'C→-1').replace('D→3', 'D→-1'));
      expect(stored()).toBe(after);
    },
  );

  it('[H5P-009] draws each choice once, by the latest opening, when the question was opened several times', () => {
    // Arrange
    const { run, drawn } = openBranchingQuestion(SCRIPT);
    run('openForm(q); openForm(q)');
    drawn();
    // Act
    const answer = run('list.removeItem(3)');
    // Assert
    expect(drawn()).toBe('A→-1 B→-1 C→-1');
    expect(run('drawnBy')).toBe(3);
    expect(answer).toBe('removed');
  });

  it('[H5P-009] takes choices after all alternatives were removed, and keeps them when it is opened again', () => {
    // Arrange
    const { run, choose, stored } = openBranchingQuestion(SCRIPT);
    run('while (list.children().length) list.removeItem(0)');
    const emptied = run('JSON.stringify(q.params.alternatives)');
    // Act
    run(`openForm(q); list.addItem(item('E')); list.addItem(item('F'))`);
    choose('E', 2);
    run(`openForm(q); list.addItem(item('G')); list.moveItem(0, 2)`);
    choose('G', 1);
    // Assert
    expect(emptied).toBe('[]');
    expect(stored()).toBe('F→-1 G→1 E→2');
  });

  it('[H5P-009] draws nothing before H5P has drawn the choices itself', () => {
    // Arrange
    const { run, drawn } = openBranchingQuestion(SCRIPT);
    run(`window.closed = new Question([item('A'), item('B')]); new H5PEditor.ListEditor(closed.list);`);
    // Act
    run('closed.list.removeItem(0)');
    // Assert
    expect(drawn()).toBe('');
  });

  it.each([
    ['a list with another name', `new List(q, { name: 'answers' }, [])`],
    [
      'the alternatives of another field',
      `new List(Object.assign({}, q, { field: { name: 'other' } }), list.field, [])`,
    ],
    ['a question without H5P’s functions', `new List({ field: q.field, params: {} }, list.field, [])`],
  ])('[H5P-009] leaves %s as it is', (_what, other) => {
    // Arrange
    const { run } = openBranchingQuestion(SCRIPT);
    run(
      `window.other = ${other}; window.before = [other.removeItem, other.moveItem, other.parent.setAlternatives];`,
    );
    // Act
    run('new H5PEditor.ListEditor(other)');
    // Assert
    expect(
      run(
        '[other.removeItem, other.moveItem, other.parent.setAlternatives].every((f, i) => f === before[i])',
      ),
    ).toBe(true);
  });

  it('[H5P-009] does no harm to an H5P editor that draws the choices again by itself', () => {
    // Arrange
    const repaired = ['addedItem', 'removedItem', 'movedItem'];
    const { run, choose, stored } = openBranchingQuestion(SCRIPT, repaired);
    choose('D', 1);
    // Act
    run('list.removeItem(0); list.moveItem(0, 1)');
    choose('B', 2);
    // Assert
    expect(stored()).toBe('C→-1 B→2 D→1');
  });

  it('[H5P-009] keeps H5P’s own class for whoever reads it, does nothing without H5P’s editor, and runs no text as code', () => {
    // Arrange
    const { run } = openBranchingQuestion(SCRIPT);
    const player = new JSDOM('<!doctype html><body><ul><li>A</li></ul></body>', {
      runScripts: 'outside-only',
    });
    const markup = player.serialize();
    // Act
    player.window.eval(SCRIPT);
    // Assert
    expect(run('widget instanceof H5PEditor.ListEditor')).toBe(true);
    expect(player.serialize()).toBe(markup);
    expect(player.window.eval('window.H5PEditor')).toBeUndefined();
    expect(codeOf(SCRIPT)).not.toMatch(/\beval\b|innerHTML|new Function/);
  });
});
