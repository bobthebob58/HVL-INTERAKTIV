/**
 * editorListRows — in H5P's editor, takes only the removed item's row off a list, not the rows below it as well.
 *
 * Why: each row of a list listens for the list's `removedItem` and leaves the page when its own place equals the
 *      removed place. The rows hear it one after the other, so once the right row is gone the next row stands in that
 *      place and leaves too, and so on to the end of the list, although their items stay in the activity. What the
 *      author then moves or removes is another item than the row shows (D-234). The editor's files are pinned and not
 *      edited (D-027), so an empty, hidden row holds the removed row's place while the rows are told.
 * Spec: H5P-009
 * Invariants:
 *   - The event, its number, its listeners and the list's items are untouched: H5P's own row removal does the work.
 *   - The empty row stands in the list only while `removeItem` runs, only when a row follows the removed one, and is
 *     taken away also when `removeItem` throws.
 *   - Only the direct rows of the one list are read, by position; a list inside a row has its own `removeItem`.
 *   - Does no harm when H5P has repaired the fault itself, and nothing where a list's element is not found or there
 *     is no H5P editor (a learner's page).
 *   - A static same-origin file with no inline code and no eval (D-070 strict policy).
 * Collaborators: apps/server/src/h5p/h5pAssets.ts (loads it after every editor script), H5P's
 *   h5peditor-list-editor.js (the rows) and h5peditor-list.js (`removeItem`), which find `H5PEditor.ListEditor` by name
 *   each time they draw a list; ./editorBranchingChoices.js, which a branching question needs once the rows below a
 *   removed one stay on the page.
 * Tests: packages/hvl-h5p-theme/test/editorListRows.test.ts,
 *   apps/server/test/h5p/editorListRows.browser.int.test.ts
 */
(function hvlEditorListRows() {
  'use strict';
  var editor = window.H5PEditor;
  if (!editor || typeof editor.ListEditor !== 'function' || window.hvlEditorListRowsStarted) return;
  window.hvlEditorListRowsStarted = true;

  /** The element that holds the rows `listEditor` draws for `list`, or undefined while the list is not on the page. */
  function rowHolder(listEditor, list) {
    var container = listEditor.container;
    if (!container) return undefined;
    var id = list.getId();
    return Array.from(container.children).find(function holds(element) {
      return element.id === id;
    });
  }

  /** Makes `list.removeItem` keep the removed row's place filled until every row has heard of the removal. */
  function keepPlaces(listEditor, list) {
    var removeItem = list.removeItem;
    list.removeItem = function removeItemAndOneRow(index) {
      var holder = rowHolder(listEditor, list);
      var next = holder && holder.children[index] && holder.children[index].nextElementSibling;
      if (!next) return removeItem.apply(this, arguments);
      var place = document.createElement('li');
      place.hidden = true;
      holder.insertBefore(place, next);
      try {
        return removeItem.apply(this, arguments);
      } finally {
        place.remove();
      }
    };
  }

  // UPSTREAM: https://github.com/h5p/h5p-editor-php-library/blob/ab2daa18bd61b19e7f8729e22eec88f3b637a868/scripts/h5peditor-list-editor.js
  // H5P has a repair that no release holds: https://github.com/h5p/h5p-editor-php-library/pull/404 (branch
  // VA-1916-editor-bug-removing-a-list-item-also-deletes-subsequent-items, commit
  // 73df7d1d8f56513d3056ed4f840575cc1c57a322), one listener for the whole list in place of one for each row.
  // Remove this file when the pinned editor holds that repair or another; its browser test then passes without it.
  // WHY: a Proxy, so that everything else that reads `H5PEditor.ListEditor` finds H5P's own.
  editor.ListEditor = new Proxy(editor.ListEditor, {
    construct: function drawList(ListEditor, args, newTarget) {
      var listEditor = Reflect.construct(ListEditor, args, newTarget);
      keepPlaces(listEditor, args[0]);
      return listEditor;
    },
  });
})();
