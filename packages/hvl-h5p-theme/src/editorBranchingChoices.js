/**
 * editorBranchingChoices — in a branching question («Forgreiningsspørsmål») of H5P's editor, keeps the choice of next
 * step of each alternative tied to that alternative, also after another one was removed or moved, and keeps an
 * alternative whose removal the author cancelled.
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
 *      A third: when the author starts to remove an alternative that alone leads to a piece, H5P puts the removal in
 *      the place of the function that draws its choice, and leaves it there when the author cancels. When the author
 *      then chooses another next step and confirms that the piece may go, H5P means to draw the choice and removes the
 *      alternative (D-236). H5P tells the two apart itself: it hands over the chosen next step, or -2 for a removal.
 *      So a removal that is handed a next step draws the choices instead.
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
 *   - A removal is held back only when it is handed a number from -1 (an end) up. A confirmed one, handed -2, nothing or
 *     the event of H5P's ordinary dialog, runs unchanged.
 *   - Does no harm when H5P draws the choices again by itself: the same choices are drawn twice. Nor when it forgets a
 *     cancelled removal itself: a removal is then never handed a next step.
 *   - A static same-origin file with no inline code and no eval (D-070 strict policy).
 * Collaborators: apps/server/src/h5p/h5pAssets.ts (loads it after every editor script), ./editorListRows.js (keeps
 *   one row for each alternative, which H5P's drawing relies on), H5P's h5peditor-list.js and h5peditor-list-editor.js
 *   (`setConfirmHandler`), H5PEditor.BranchingQuestion (`setAlternatives`, `replaceContentIdWithSelector`) and
 *   H5PEditor.BranchingScenario (what is drawn, `renderBranchingOptions`, `handleDelete`).
 * Tests: packages/hvl-h5p-theme/test/editorBranchingChoices.test.ts,
 *   apps/server/test/h5p/editorBranchingChoices.browser.int.test.ts,
 *   apps/server/test/h5p/editorCancelledRemoval.browser.int.test.ts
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

  /**
   * Draws the choices of `question` again after a removal and a move, and keeps the arrays they read equal.
   * Returns the function that draws them.
   */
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

    function drawAgain() {
      followStored();
      if (drawChoice) question.replaceContentIdWithSelector(drawChoice);
    }

    function drawAgainAfter(name) {
      var change = list[name];
      list[name] = function changeAndDrawChoices() {
        var result = change.apply(this, arguments);
        drawAgain();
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
    return drawAgain;
  }

  /** Has a removal that H5P kept after «Avbryt» (cancel) draw the choices when H5P hands it a chosen next step. */
  function forgetCancelledRemovals(listEditor, drawAgain) {
    var setConfirmHandler = listEditor.setConfirmHandler;
    if (typeof setConfirmHandler !== 'function') return;
    listEditor.setConfirmHandler = function setHandlerOfRemovals(handler) {
      return setConfirmHandler.call(this, function askBeforeRemoval(item, index, offset, remove) {
        return handler.call(this, item, index, offset, function removeOrDrawChoices(next) {
          if (typeof next === 'number' && next >= -1) return drawAgain();
          return remove.apply(this, arguments);
        });
      });
    };
  }

  // UPSTREAM: https://github.com/h5p/h5p-editor-branching-question/blob/1.0.5/index.js (no issue filed yet; docs/upstream/h5p-editor-branching-choices.md)
  // Remove this file when the pinned BranchingQuestion or BranchingScenario editor draws the choices again after a
  // removal and a move by itself, reads the stored alternatives and forgets a cancelled removal; its two browser tests
  // then pass without it.
  // WHY: a Proxy, so that everything else that reads `H5PEditor.ListEditor` finds H5P's own.
  editor.ListEditor = new Proxy(editor.ListEditor, {
    construct: function drawList(ListEditor, args, newTarget) {
      var question = questionOf(args[0]);
      var drawAgain = question && keepChoices(question, args[0]);
      var listEditor = Reflect.construct(ListEditor, args, newTarget);
      if (question) forgetCancelledRemovals(listEditor, drawAgain);
      return listEditor;
    },
  });
})();
