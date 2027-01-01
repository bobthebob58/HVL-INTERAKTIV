/**
 * columnReportRules — the pure checks behind ./columnResults.js: which version of the activity the page shows, whether
 * a scored report is about a part of a piece, and whether a report saved in an earlier visit can be used.
 *
 * Why: ./columnResults.js decides what a «Kolonne» (H5P.Column) counts as a finished task (D-240). These checks read
 *      their arguments and answer, and change nothing; they are kept apart so that each file has one job.
 * Spec: LTI-012, H5P-005, PROD-020
 * Invariants:
 *   - Reads only its arguments and `H5PIntegration.ajax`; changes, sends, stores and logs nothing.
 *   - A saved report is usable only for the same ID in the same place, finite points from 0 to the maximum, and a
 *     maximum above 0 that equals the piece's own `getMaxScore()`. The version is checked where the reports are read.
 *   - Defined once per window, as a read-only global, before ./columnResults.js reads it. In H5P's editor nothing
 *     reads it.
 * Collaborators: ./columnResults.js (the only reader; loaded after this file), apps/server/src/h5p/h5pAssets.ts
 *   (loads both), apps/server/src/learningDesign/safeEditing/contentVersionOnPages.ts (puts the version on the page).
 * Tests: packages/hvl-h5p-theme/test/columnResults.test.ts, packages/hvl-h5p-theme/test/columnResultsSaved.test.ts,
 *   packages/hvl-h5p-theme/test/columnResultsTasks.test.ts
 */
(function hvlColumnReportRules() {
  'use strict';
  if (window.hvliColumnReportRules) return;
  var PART_ID = 'http://h5p.org/x-api/h5p-subContentId';

  /** The version of the activity on this page (contentVersionOnPages.ts), or 0 when the page does not say. */
  function pageVersion() {
    var ajax = (window.H5PIntegration || {}).ajax || {};
    var match = /[?&]contentVersion=(\d+)/.exec(String(ajax.contentUserData));
    return match ? Number(match[1]) : 0;
  }

  /** Whether a scored report is about a part of the piece that raised it, not about the piece. */
  function isPart(event, piece) {
    var about = event.getVerifiedStatementValue(['object', 'definition', 'extensions', PART_ID]);
    return (about || '') !== (piece.subContentId || '');
  }

  /** Whether a saved report can stand for the piece's own. */
  function isUsable(saved, piece) {
    return (
      !!saved &&
      typeof saved.id === 'string' &&
      saved.id !== '' &&
      saved.id === piece.subContentId &&
      Number.isFinite(saved.raw) &&
      Number.isFinite(saved.max) &&
      saved.raw >= 0 &&
      saved.raw <= saved.max &&
      saved.max > 0 &&
      typeof piece.getMaxScore === 'function' &&
      piece.getMaxScore() === saved.max
    );
  }

  Object.defineProperty(window, 'hvliColumnReportRules', {
    value: Object.freeze({ pageVersion: pageVersion, isPart: isPart, isUsable: isUsable }),
  });
})();
