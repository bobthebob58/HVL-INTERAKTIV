/**
 * editorBranchingChoices — in a branching question («Forgreiningsspørsmål») of H5P's editor, keeps the choice of next
 * step of each alternative tied to that alternative, also after another one was removed or moved.
 *
 * Why: H5P ties the choice («Avanserte val for forgreining») to the place the alternative had when the choice was drawn,
 *      and of the changes to the list, only an addition makes H5P draw the choices again (it also does so when the
 *      question is opened, and when a piece of the scenario is deleted). After an alternative is moved or removed, a
 *      choice made for one is stored on another, without a message (D-234). H5P's own way of drawing the choices is
 *      therefore run once after each removal and each move.
 *      A second fault has the same root: when the last alternative is removed, H5P's list starts a new array, while
 *      the choices go on reading the old one. A choice for an alternative that is added then fails, and once the
 *      question has been opened again, adding an alternative takes every choice away. The arrays the choices read are
 *      therefore kept equal to the stored one.
 * Spec: H5P-009
 * Invariants:
 *   - Touches only the list `alternatives` of a `branchingQuestion` that has H5P's two functions for the choices;
 *     every other list is left as it is, and so is a page without H5P's editor (a learner's).
 *   - The function H5P gave last draws the choices, once for each alternative. No event is raised: an `addedItem`
 *     would also run the functions of earlier openings and say that an item came.
 *   - A choice is read from the stored alternatives and written back unchanged; nothing is drawn before H5P has drawn
 *     the choices itself.
 *   - The stored array holds the author's alternatives alone; only arrays that were stored earlier are filled from it. An
 *     emptied question stores an empty array where H5P stores none, so that the choices have an array to read.
 *   - Does no harm when H5P draws the choices again by itself: the same choices are drawn twice.
 *   - A static same-origin file with no inline code and no eval (D-070 strict policy).
 * Collaborators: apps/server/src/h5p/h5pAssets.ts (loads it after every editor script), ./editorListRows.js (keeps
 *   one row for each alternative, which H5P's drawing relies on), H5P's h5peditor-list.js, H5PEditor.BranchingQuestion
 *   (`setAlternatives`, `replaceContentIdWithSelector`) and H5PEditor.BranchingScenario (what is drawn).
 * Tests: packages/hvl-h5p-theme/test/editorBranchingChoices.test.ts,
 *   apps/server/test/h5p/editorBranchingChoices.browser.int.test.ts
 */
(function hvlEditorBranchingChoices() {
  'use strict';
  var editor = window.H5PEditor;
  if (!editor || typeof editor.ListEditor !== 'function' || window.hvlEditorBranchingChoicesStarted) return;
  window.hvlEditorBranchingChoicesStarted = true;

  /** The branching question whose alternatives `list` holds, or undefined for any other list. */
  function questionOf(list) {
    var question = list.parent;
    if (!list.field || list.field.name !== 'alternatives' || !question || !question.field) return undefined;
    var known =
      question.field.name === 'branchingQuestion' &&
      typeof question.setAlternatives === 'function' &&
      typeof question.replaceContentIdWithSelector === 'function';
    return known ? question : undefined;
  }

  /** Draws the choices of `question` again after a removal and a move, and keeps the arrays they read equal. */
  function keepChoices(question, list) {
    var drawChoice;
    var readArrays = [];

    /** Gives every array a choice may read the alternatives that are stored. */
    function followStored() {
      if (!Array.isArray(question.params.alternatives)) question.params.alternatives = [];
      var stored = question.params.alternatives;
      readArrays.forEach(function fill(read) {
        if (read !== stored) read.splice.apply(read, [0, read.length].concat(stored));
      });
      if (readArrays.indexOf(stored) === -1) readArrays.push(stored);
    }

    function drawAgainAfter(name) {
      var change = list[name];
      list[name] = function changeAndDrawChoices() {
        var result = change.apply(this, arguments);
        followStored();
        if (drawChoice) question.replaceContentIdWithSelector(drawChoice);
        return result;
      };
    }

    // WHY: registered while the list is drawn, before H5P's own listener, which reads the arrays.
    list.on('addedItem', followStored);
    drawAgainAfter('removeItem');
    drawAgainAfter('moveItem');
    var setAlternatives = question.setAlternatives;
    question.setAlternatives = function setAlternativesAndRemember(draw) {
      drawChoice = draw;
      followStored();
      return setAlternatives.apply(this, arguments);
    };
  }

  // UPSTREAM: https://github.com/h5p/h5p-editor-branching-question/blob/1.0.5/index.js (no issue filed yet; docs/upstream/h5p-editor-branching-choices.md)
  // Remove this file when the pinned BranchingQuestion or BranchingScenario editor draws the choices again after a
  // removal and a move by itself and reads the stored alternatives; its browser test then passes without it.
  // WHY: a Proxy, so that everything else that reads `H5PEditor.ListEditor` finds H5P's own.
  editor.ListEditor = new Proxy(editor.ListEditor, {
    construct: function drawList(ListEditor, args, newTarget) {
      var question = questionOf(args[0]);
      if (question) keepChoices(question, args[0]);
      return Reflect.construct(ListEditor, args, newTarget);
    },
  });
})();
