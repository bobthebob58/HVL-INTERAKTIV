/**
 * summaryRestore — lets an «Oppsummering» (H5P.Summary) keep all its points when it is opened again.
 *
 * Why: H5P.Summary numbers its statements on through all its groups, and its record of answers (`userResponses`) holds
 *      a statement's place within its group. `storeUserResponse` turns the first into the second. While a saved
 *      Summary is opened again, the library hands that function the place instead, which is right for the first group
 *      only: every later group loses its point or gets another answer's. A «Kolonne», a book and a presentation read
 *      those points, so a learner who took a break got a score that was too low (D-240).
 * Spec: LTI-012, H5P-005, H5P-009
 * Invariants:
 *   - Only while `createQuestion` runs (the Summary draws itself and restores its answers) is the number taken for the
 *     place it is; a learner's click goes through H5P's function unchanged.
 *   - H5P's own functions run; only the number they put last in the record is replaced. Sends and stores nothing.
 *   - Not in H5P's editor. Installed once per window; never throws into H5P's code of its own.
 *   - A Summary at the end of an «Interaktiv video» draws itself when it is shown, so its restored points count from
 *     then on, as for H5P's own first group.
 * Collaborators: H5P Core (`H5P.newRunnable`), H5P.Summary 1.10; ./columnResults.js (the other half of a score after a
 *   break); apps/server/src/h5p/h5pAssets.ts (loads both into every player page).
 * Tests: packages/hvl-h5p-theme/test/summaryRestore.test.ts, apps/server/test/h5p/summaryRestore.browser.int.test.ts
 */
(function hvlSummaryRestore() {
  'use strict';
  var h5p = window.H5P;
  if (window.hvliSummaryRestore || window.H5PEditor || !h5p || typeof h5p.newRunnable !== 'function') return;
  Object.defineProperty(window, 'hvliSummaryRestore', { value: true });

  // UPSTREAM: https://github.com/h5p/h5p-summary/blob/1f2d338f4570156dffa5b48bfdb923034d69dcb9/js/summary.js (no issue filed yet; docs/upstream/h5p-summary-restored-answers.md)
  // `createQuestion` calls `storeUserResponse(panelIndex, summaryIndex)` and `storeUserResponse(panelIndex, 0)`, where
  // `selectedAlt` hands it the statement's running number. Remove this file when an installed H5P.Summary restores its
  // points itself: a Summary of three groups in summaryRestore.browser.int.test.ts then keeps them without this file,
  // and loses them with it.
  var original = h5p.newRunnable;

  /** Wraps the two functions of H5P.Summary, once the library is on the page. */
  function repair() {
    var summary = h5p.Summary && h5p.Summary.prototype;
    if (!summary || summary.hvliRestores) return;
    var createQuestion = summary.createQuestion;
    var storeUserResponse = summary.storeUserResponse;
    if (typeof createQuestion !== 'function' || typeof storeUserResponse !== 'function') return;
    summary.hvliRestores = true;
    summary.createQuestion = function createQuestionRestoring() {
      this.hvliRestoring = true;
      try {
        return createQuestion.apply(this, arguments);
      } finally {
        this.hvliRestoring = false;
      }
    };
    summary.storeUserResponse = function storeRestoredResponse(group, number) {
      storeUserResponse.apply(this, arguments);
      var record = this.hvliRestoring && this.userResponses && this.userResponses[group];
      if (record && record.length) record[record.length - 1] = number;
    };
  }

  h5p.newRunnable = function newRunnable() {
    // WHY: the libraries load after the theme's scripts, and Core copies a library's prototype when it makes a piece.
    if (!window.H5PEditor) repair();
    return original.apply(this, arguments);
  };
})();
