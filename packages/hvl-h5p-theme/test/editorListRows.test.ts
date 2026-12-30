/**
 * Tests for the script that takes only the removed item's row off a list of H5P's editor (src/editorListRows.js), in a
 * simulated document (jsdom) with a stand-in that draws and removes rows the way the pinned H5P editor does: each row
 * listens for `removedItem` and leaves when its own place equals the removed place. The rows on the page match the
 * list's items after a removal by index, after all items are removed and after another widget drew the list; a list
 * inside a row and a listener of someone else's are left alone; an H5P editor that has repaired the fault itself still
 * works, and a document without H5P's editor is left as it is. Real H5P in Chromium:
 * apps/server/test/h5p/editorListRows.browser.int.test.ts.
 *
 * Spec: H5P-009
 */
import { JSDOM, VirtualConsole } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { codeOf, repairScript } from './support/repairDocument.js';

const SCRIPT = repairScript('editorListRows.js');

type Listener = (event: { data: number }) => void;
interface StandInList {
  items: string[];
  on(listener: Listener): void;
  removeItem(index: number): void;
}
interface StandInEditor {
  container?: Element;
}
type ListEditorClass = new (list: StandInList) => StandInEditor;
interface EditorWindow {
  document: Document;
  H5PEditor?: { ListEditor: ListEditorClass };
}

/** H5P's own removal of rows: `pinned` as the pinned editor has it, `repaired` with one listener for the whole list. */
const ROWS = {
  pinned: `items.forEach(function (text) {
    var row = addRow(text);
    list.on(function (event) {
      if (event.data !== Array.from(ul.children).indexOf(row)) return;
      row.remove();
    });
  });`,
  repaired: `items.forEach(addRow);
  list.on(function (event) { ul.children[event.data].remove(); });`,
};

/** H5P's list and list editor, cut to what a removal touches. */
const h5p = (rows: string) => `
window.List = function List(id, items) {
  var list = this, listeners = [];
  list.items = items;
  list.getId = function () { return id; };
  list.on = function (listener) { listeners.push(listener); };
  list.removeItem = function (index) {
    if (!(index in items)) throw new Error('no such item');
    items.splice(index, 1);
    listeners.slice().forEach(function (listener) { listener({ data: index }); });
  };
  list.removeAllItems = function () { while (items.length) list.removeItem(0); };
};
window.H5PEditor = { ListEditor: function ListEditor(list) {
  var items = list.items, ul = document.createElement('ul');
  ul.id = list.getId();
  function addRow(text) {
    var row = document.createElement('li');
    row.textContent = text;
    ul.append(row);
    return row;
  }
  ${rows}
  this.appendTo = function (container) { this.container = container; container.append(document.createElement('div'), ul); };
  this.remove = function () { ul.remove(); };
} };`;

/** Opens a document with the stand-in and the script, and draws one list of four items in it. */
function openList(rows: keyof typeof ROWS) {
  const dom = new JSDOM('<!doctype html><body><div id="field"></div></body>', {
    runScripts: 'outside-only',
    virtualConsole: new VirtualConsole(),
  });
  dom.window.eval(h5p(ROWS[rows]));
  dom.window.eval(SCRIPT);
  dom.window.eval(`
    window.list = new List('answers', ['A', 'B', 'C', 'D']);
    window.draw = function () {
      window.widget = new H5PEditor.ListEditor(list);
      widget.appendTo(document.getElementById('field'));
    };
    draw();`);
  const { document } = dom.window;
  const shown = () => [...document.querySelectorAll('#answers > li')].map((row) => row.textContent);
  const run = (code: string): unknown => dom.window.eval(code);
  return { shown, run, items: () => run('list.items') as string[] };
}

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
