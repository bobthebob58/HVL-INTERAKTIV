/**
 * Tests for the script that takes only the removed item's row off a list of H5P's editor (src/editorListRows.js), in a
 * simulated document (jsdom) with a stand-in (./support/editorListStandIn.ts) that draws and removes rows the way the
 * pinned H5P editor does: each row listens for `removedItem` and leaves when its own place equals the removed place.
 * The rows on the page match the list's items after a removal by index, after all items are removed and after another
 * widget drew the list; the focus
 * goes to the next row's button when the removed row held it, and stays where it is when it stood elsewhere; a list
 * inside a row and a listener of someone else's are left alone; an H5P editor that has repaired the fault itself still
 * works, and a document without H5P's editor is left as it is. Real H5P in Chromium:
 * apps/server/test/h5p/editorListRows.browser.int.test.ts.
 *
 * Spec: H5P-009, UD-006
 */
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { openList, SCRIPT, type EditorWindow } from './support/editorListStandIn.js';
import { codeOf } from './support/repairDocument.js';

describe('[H5P-009] the script that takes only the removed row off a list of H5P’s editor', () => {
  it.each([
    ['the first', 0, ['B', 'C', 'D']],
    ['the second', 1, ['A', 'C', 'D']],
    ['the last', 3, ['A', 'B', 'C']],
  ])('[H5P-009] removes the row of %s item and no other', (_which, index, left) => {
    // Arrange
    const { shown, run, items } = openList('pinned');
    // Act
    run(`list.removeItem(${index})`);
    // Assert
    expect(items()).toEqual(left);
    expect(shown()).toEqual(left);
  });

  it('[H5P-009] leaves no row when all items are removed, and the right rows after the list is drawn again', () => {
    // Arrange
    const emptied = openList('pinned');
    const drawnAgain = openList('pinned');
    // Act
    emptied.run('list.removeAllItems()');
    drawnAgain.run('widget.remove(); draw(); list.removeItem(1)');
    // Assert
    expect(emptied.shown()).toEqual([]);
    expect(drawnAgain.shown()).toEqual(['A', 'C', 'D']);
  });

  it('[H5P-009] tells every other listener the removed place once, and leaves a list inside a row alone', () => {
    // Arrange
    const { shown, run } = openList('pinned');
    run(`window.seen = []; list.on(function (event) { seen.push(event.data); });
      window.inner = new List('inner', ['x', 'y', 'z']);
      new H5PEditor.ListEditor(inner).appendTo(document.querySelector('#answers > li:nth-child(3)'));`);
    // Act
    run('list.removeItem(0)');
    const before = run(`document.querySelectorAll('#inner > li').length`);
    run('inner.removeItem(0)');
    // Assert
    expect(run('seen')).toEqual([0]);
    expect(before).toBe(3);
    expect(shown()).toEqual(['B', 'Cyz', 'D']);
  });

  it.each([
    ['the row that took its place', 1, 'C'],
    ['the row before it, when it was the last', 3, 'C'],
  ])('[H5P-009][UD-006] moves the focus from a removed row to the button of %s', (_where, index, name) => {
    // Arrange: the author pressed the row's own button, so the focus is on it
    const { run } = openList('pinned');
    run(`document.querySelectorAll('#answers > li .remove')[${index}].focus()`);
    // Act
    run(`list.removeItem(${index})`);
    // Assert
    expect(run('document.activeElement.className')).toBe('remove');
    expect(run(`document.activeElement.closest('li').textContent`)).toBe(name);
  });

  it('[H5P-009][UD-006] moves the focus to the button that adds a row when the only row goes', () => {
    // Arrange
    const { run } = openList('pinned');
    run(`list.removeItem(3); list.removeItem(2); list.removeItem(1);
      document.querySelector('#answers > li .remove').focus();`);
    // Act
    run('list.removeItem(0)');
    // Assert
    expect(run('document.activeElement.id')).toBe('add-to-answers');
  });

  it('[H5P-009][UD-006] leaves the focus alone when it stands outside the removed row', () => {
    // Arrange
    const { run } = openList('pinned');
    const focused = () =>
      run(`document.activeElement.closest('li')?.textContent ?? document.activeElement.id`);
    run(`document.querySelector('#answers > li:nth-child(3) .remove').focus()`);
    // Act
    run('list.removeItem(0)');
    const inAnotherRow = focused();
    run(`document.getElementById('add-to-answers').focus(); list.removeItem(0)`);
    // Assert
    expect(inAnotherRow).toBe('C');
    expect(focused()).toBe('add-to-answers');
  });

  it('[H5P-009] puts no empty row in the list when no row follows the removed one', () => {
    // Arrange
    const { run } = openList('pinned');
    run(
      `window.rows = []; list.on(function () { rows.push(document.querySelectorAll('#answers > li').length); });`,
    );
    // Act
    run('list.removeItem(3); list.removeItem(0)');
    // Assert: three rows are left after the last went; two and the empty row are there while the first goes
    expect(run('rows')).toEqual([3, 3]);
  });

  it('[H5P-009] takes its empty row away when H5P refuses the removal', () => {
    // Arrange
    const { shown, run } = openList('pinned');
    run('list.items.length = 1');
    // Act
    const refused = () => run('list.removeItem(1)');
    // Assert
    expect(refused).toThrow('no such item');
    expect(shown()).toEqual(['A', 'B', 'C', 'D']);
  });

  it('[H5P-009] does no harm to an H5P editor that has repaired the fault itself', () => {
    // Arrange
    const { shown, run } = openList('repaired');
    // Act
    run('list.removeItem(0); list.removeItem(1)');
    // Assert
    expect(shown()).toEqual(['B', 'D']);
  });

  it('[H5P-009] keeps H5P’s own class for whoever reads it, does nothing without H5P’s editor, and runs no text as code', () => {
    // Arrange
    const { run } = openList('pinned');
    const player = new JSDOM('<!doctype html><body><ul><li>A</li></ul></body>', {
      runScripts: 'outside-only',
    });
    const markup = player.serialize();
    // Act
    player.window.eval(SCRIPT);
    // Assert
    expect(run('widget instanceof H5PEditor.ListEditor')).toBe(true);
    expect(player.serialize()).toBe(markup);
    expect((player.window as unknown as EditorWindow).H5PEditor).toBeUndefined();
    expect(codeOf(SCRIPT)).not.toMatch(/\beval\b|innerHTML|new Function/);
  });
});
