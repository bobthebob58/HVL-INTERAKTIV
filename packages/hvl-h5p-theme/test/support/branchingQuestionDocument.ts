/**
 * branchingQuestionDocument — opens a simulated document (jsdom) with a branching question of H5P's editor cut to its
 * alternatives and their choices of next step, for the test of src/editorBranchingChoices.js.
 *
 * Why: H5P's own files need the whole editor and React. What the script changes is how three of them work together in
 *      four things: which array a choice reads, which place it was drawn for, when the choices are drawn, and which
 *      function the scenario calls when the author confirms that a piece may go.
 * Spec: H5P-009
 * Invariants:
 *   - The stand-in keeps H5P's behaviour in those four things, faults included: the list starts a new array after it
 *     was emptied (h5peditor-list.js), a choice keeps the array and the place it was drawn with
 *     (H5PEditor.BranchingScenario, `addBranchingOptionsToEditor`), each opening of the question adds one more
 *     listener for `addedItem` alone (H5PEditor.BranchingQuestion, `setAlternatives`), and a removal the author is asked
 *     about takes the place of the function that draws the choice (`renderBranchingOptions`), also after a cancel.
 *   - H5P's code and the script run only through `window.eval` (`runScripts: 'outside-only'`).
 * Collaborators: ../../src/editorBranchingChoices.js, ./repairDocument.ts (reads the script).
 * Tests: packages/hvl-h5p-theme/test/editorBranchingChoices.test.ts
 */
import { JSDOM, VirtualConsole } from 'jsdom';

const LIST = `
window.List = function List(parent, field, items) {
  var list = this, listeners = {};
  var children = items.slice(), stored = items;
  parent.params[field.name] = items;
  list.parent = parent;
  list.field = field;
  list.children = function () { return children; };
  list.on = function (type, listener) { (listeners[type] = listeners[type] || []).push(listener); };
  function tell(type) { (listeners[type] || []).slice().forEach(function (listener) { listener(); }); }
  list.addItem = function (item) {
    if (!stored) stored = parent.params[field.name] = [];
    stored.push(item);
    children.push(item);
    tell('addedItem');
  };
  list.removeItem = function (index) {
    children.splice(index, 1);
    stored.splice(index, 1);
    if (!stored.length) { stored = undefined; delete parent.params[field.name]; }
    tell('removedItem');
    return 'removed';
  };
  list.moveItem = function (from, to) {
    children.splice(to, 0, children.splice(from, 1)[0]);
    stored.splice(to, 0, stored.splice(from, 1)[0]);
    tell('movedItem');
  };
};
window.H5PEditor = {
  ListEditor: function ListEditor(list) {
    var editor = this, ask;
    editor.list = list;
    editor.setConfirmHandler = function (handler) { ask = handler; };
    editor.pressRemove = function (index) {
      ask(list.children()[index], index, { top: 0 }, function () { list.removeItem(index); });
    };
  },
};`;

/** The question; `drawnOn` are the list's events on which H5P draws the choices again. */
const question = (drawnOn: string[]) => `
window.Question = function Question(items) {
  var question = this;
  question.field = { name: 'branchingQuestion' };
  question.params = {};
  question.list = new List(question, { name: 'alternatives' }, items);
  question.setAlternatives = function (draw) {
    ${JSON.stringify(drawnOn)}.forEach(function (type) {
      question.list.on(type, function () { question.replaceContentIdWithSelector(draw); });
    });
    question.replaceContentIdWithSelector(draw);
  };
  question.replaceContentIdWithSelector = function (draw) {
    question.list.children().forEach(function (child, index) { draw(index, child); });
  };
};
/** Opens the question's form, as the scenario's editor does each time the author opens it. */
window.openForm = function (question) {
  var alternatives = question.params.alternatives, opening = (openings += 1), kept = [];
  if (window.widget) widget.setConfirmHandler(function (item, index, offset, remove) { kept[index] = remove; });
  /** The author's «Slett»: \`next\` is the chosen next step, or -2 when an alternative is being removed. */
  window.confirmPiece = function (index, next) {
    if (next !== -2) alternatives[index].next = next;
    kept[index](next);
  };
  question.setAlternatives(function (index, child) {
    var item = alternatives === undefined ? undefined : alternatives[index];
    var next = item === undefined ? -1 : item.next;
    question.list.children()[index].next = next;
    drawn.push([child.text, next]);
    window.drawnBy = opening;
    child.choose = function (id) { alternatives[index].next = id; };
    kept[index] = function (id) { drawn.push([child.text, id]); };
  });
};`;

/**
 * Opens a branching question with the alternatives A to D, none with a next step, runs the script and opens the form.
 * @param script - The script's source, or an empty string to see the stand-in without it.
 * @param drawnOn - The events on which H5P itself draws the choices again; the pinned editor has `addedItem` alone.
 * @returns `run` (evaluates code in the document, where `q` is the question and `list` its alternatives, and `drawnBy` says which
 *   opening of the form drew last), `choose`
 *   (makes the choice shown beside an alternative), `stored` («A→3» for each stored alternative) and `drawn` (the
 *   choices drawn since the last call).
 */
export function openBranchingQuestion(script: string, drawnOn = ['addedItem']) {
  const dom = new JSDOM('<!doctype html><body></body>', {
    runScripts: 'outside-only',
    virtualConsole: new VirtualConsole(),
  });
  const run = (code: string): unknown => dom.window.eval(code);
  run(LIST);
  run(question(drawnOn));
  run(script);
  run(`
    window.drawn = [];
    window.openings = 0;
    window.item = function (text) { return { text: text, next: -1 }; };
    window.q = new Question(['A', 'B', 'C', 'D'].map(item));
    window.list = q.list;
    window.widget = new H5PEditor.ListEditor(list);
    openForm(q);`);
  const choose = (text: string, id: number) =>
    run(`list.children().find(function (child) { return child.text === '${text}'; }).choose(${id})`);
  const stored = () =>
    run(`(q.params.alternatives || []).map(function (a) { return a.text + '→' + a.next; }).join(' ')`);
  const drawn = () => run('drawn.splice(0).map(function (d) { return d.join("→"); }).join(" ")');
  drawn();
  return { run, choose, stored, drawn };
}
