/**
 * A stand-in for the list editor of H5P's editor, in a simulated document (jsdom), for the tests of
 * src/editorListRows.js: it draws rows with a remove button and a button that adds one, and removes rows the way the
 * pinned editor does, or the way a repaired one would.
 *
 * Why: the script's rule depends on how each row listens, which jsdom can run without the whole of H5P's editor.
 * Spec: H5P-009, UD-006
 * Tests: packages/hvl-h5p-theme/test/editorListRows.test.ts
 */
import { JSDOM, VirtualConsole } from 'jsdom';
import { repairScript } from './repairDocument.js';

/** The script under test. */
export const SCRIPT = repairScript('editorListRows.js');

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
/** The parts of a document's window the test reads. */
export interface EditorWindow {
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
  var add = document.createElement('div');
  add.id = 'add-to-' + ul.id;
  add.tabIndex = 0;
  function addRow(text) {
    var row = document.createElement('li');
    row.textContent = text;
    var bar = document.createElement('div'), remove = document.createElement('div');
    bar.className = 'list-item-title-bar';
    remove.className = 'remove';
    remove.tabIndex = 0;
    bar.append(remove);
    row.prepend(bar);
    ul.append(row);
    return row;
  }
  ${rows}
  this.appendTo = function (container) { this.container = container; container.append(document.createElement('div'), ul, add); };
  this.remove = function () { ul.remove(); add.remove(); };
} };`;

/**
 * Opens a document with the stand-in and the script, and draws one list of four items in it.
 * @param rows - Which of H5P's removals the stand-in has.
 * @returns The rows' texts on the page, a way to run code in the page, and the list's items.
 */
export function openList(rows: keyof typeof ROWS) {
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
