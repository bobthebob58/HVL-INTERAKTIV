/**
 * columnResults — makes a «Kolonne» (H5P.Column) that is the activity itself count each task once, when the task is
 * finished, and remember the finished tasks after the page has been opened again.
 *
 * Why: a learner's score for a «Kolonne» is the sum H5P.Column sends when every piece it counts as a task has reported
 *      a score (LTI-012). Two faults make that sum wrong or keep it from coming (D-240):
 *      - A Single Choice Set and a Summary report each question as they go, 1 point at most, and their own total at
 *        the end. The Column takes the first question for the whole piece, so a set last on the page gives a score at
 *        its first question, and one right answer of two can become 100 %.
 *      - The Column keeps the reports in memory only. After a break it waits for every task again, also for a finished
 *        set with every answer right, which has no button left, and no score comes.
 * Spec: LTI-012, H5P-005, H5P-009, INS-001
 * Invariants:
 *   - Only the page's own activity (Core's `standalone`), and only when it is an H5P.Column: a chapter of a book is
 *     left alone, since a book adds up its pieces itself. Never in H5P's editor. A piece inside an H5P.Row is counted
 *     as H5P counts it.
 *   - A report about a part of a piece (its statement names another `subContentId` than the piece's) is not handed to
 *     the Column. The event is unchanged for the bridge and the list «Ting å sjå på att» (Things to look at again).
 *   - A piece's own report above its maximum is not handed to the Column either: a Single Choice Set left between an
 *     answer and the next question counts that answer twice when it is opened again. Taken again, it counts.
 *   - The last report of each piece is saved in the Column's own saved state (`hvliTaskResults`): place, ID, points,
 *     maximum and the activity's version. No number is worked out here: each was in a report H5P raised.
 *   - A saved report is used only for the same version, the same ID in the same place, finite points from 0 to the
 *     maximum, and a maximum above 0 that equals the piece's own `getMaxScore()`. Anything else is ignored.
 *   - Opening a finished activity uses no saved report: they are handed over at the first report of a whole piece
 *     after H5P's `initialized`, and a video's when it has loaded. The Column adds up and sends the score itself, once.
 *     Some pieces repeat their own result as they open: a presentation left on its summary slide, a Multiple Choice
 *     that checks itself. When every task does, the Column sends its score at each opening, as without this file.
 *   - PRIVACY: sends and logs nothing. A task that is reset keeps its saved points until a new result (DATA-012).
 *   - Installed once per window; never throws into H5P's code; without the functions it expects, H5P runs as it is.
 * Collaborators: H5P Core (`H5P.newRunnable`, `H5P.XAPIEvent`), H5P.Column 1.18 and 1.22; ./summaryRestore.js (a
 *   Summary's own points after a break); apps/server/src/h5p/h5pAssets.ts (loads both into every player page);
 *   apps/server/src/learningDesign/safeEditing/contentVersionOnPages.ts (puts the version on the page).
 * Tests: packages/hvl-h5p-theme/test/columnResults.test.ts, packages/hvl-h5p-theme/test/columnResultsSaved.test.ts,
 *   apps/server/test/h5p/columnResults.browser.int.test.ts, apps/server/test/h5p/columnWholePieces.browser.int.test.ts,
 *   apps/server/test/h5p/columnResultsResumed.browser.int.test.ts, apps/server/e2e/columnScoreToCanvas.e2e.test.ts
 */
(function hvlColumnResults() {
  'use strict';
  var h5p = window.H5P;
  if (window.hvliColumnResults || window.H5PEditor || !h5p || typeof h5p.newRunnable !== 'function') return;
  Object.defineProperty(window, 'hvliColumnResults', { value: true });

  // UPSTREAM: https://github.com/h5p/h5p-column/blob/9f559cfc17359ffa205fb2c0af429abc15c26e07/scripts/h5p-column.js (no issue filed yet; docs/upstream/h5p-column-task-results.md)
  // `trackScoring` takes any scored report a task raises for the task's result, and `getCurrentState` leaves those
  // results out. Remove this file when the installed Column reads only a task's own result and restores it: the
  // browser tests named above then pass without it.
  var FIELD = 'hvliTaskResults';
  var PART_ID = 'http://h5p.org/x-api/h5p-subContentId';
  var original = h5p.newRunnable;
  /** The Column being built, while its constructor runs; null otherwise. */
  var building = null;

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

  /** Hands the Column the saved report of every piece that has not reported in this visit. */
  function handOver(column) {
    column.tasks.forEach(function each(task, place) {
      var saved = column.saved[place];
      if (!task || column.reports[place] || !isUsable(saved, task.piece)) return;
      column.reports[place] = saved;
      var event = new h5p.XAPIEvent();
      event.setScoredResult(saved.raw, saved.max);
      // WHY: only the Column's listener is called; the event is not raised, so no one else takes it for an answer.
      // The Column raises a `progressed` of its own for each, which the bridge leaves out.
      task.listener.call(task.piece, event);
    });
  }

  /** The Column's listener for one piece, without the reports about parts of it, and with a memory. */
  function listenerFor(column, place, piece, listener) {
    return function onReport(event) {
      var report = null;
      try {
        if (event.getScore() !== null) {
          if (isPart(event, piece)) return;
          report = { id: piece.subContentId, raw: event.getScore(), max: event.getMaxScore() };
          if (report.max !== null && report.raw > report.max) return;
        }
      } catch {
        // WHY: a report this script cannot read is the Column's to judge, as without the script.
      }
      listener.call(this, event);
      if (!report) return;
      try {
        column.reports[place] = report;
        // WHY: after the Column has heard this one. Only the last report handed over can then complete the Column,
        // which sends its score at every report it hears while complete; so the score is sent once.
        column.answered = column.answered || column.opened;
        if (column.answered) handOver(column);
      } catch {
        // WHY: nothing this memory does may stop the activity.
      }
    };
  }

  /** Tries the saved reports again when a piece has loaded: until then a video leaves out its end summary's maximum. */
  function onResize(column) {
    try {
      if (column.answered) handOver(column);
    } catch {
      // WHY: nothing this memory does may stop the activity.
    }
  }

  /** Puts `listenerFor` in place of the listener the Column adds to a piece it counts as a task. */
  function watch(column, piece) {
    var place = column.tasks.push(null) - 1;
    if (!piece || typeof piece.on !== 'function') return;
    var on = piece.on;
    piece.on = function onFromColumn(type, listener, thisArg) {
      if (type !== 'xAPI' || typeof listener !== 'function' || building !== column || column.tasks[place])
        return on.apply(this, arguments);
      column.tasks[place] = { piece: piece, listener: listener };
      // WHY: H5P.InteractiveVideo raises `resize` when it has loaded and added its end summary.
      on.call(this, 'resize', onResize.bind(null, column));
      return on.call(this, type, listenerFor(column, place, piece, listener), thisArg);
    };
  }

  /** Reads the saved reports back and adds them to every state the Column gives H5P to save. */
  function remember(column, instance, previousState) {
    var version = pageVersion();
    if (!version || !instance || typeof instance.getCurrentState !== 'function') return;
    var kept = previousState && previousState[FIELD];
    if (kept && kept.version === version && kept.tasks) column.saved = Object.assign({}, kept.tasks);
    var getCurrentState = instance.getCurrentState;
    instance.getCurrentState = function getStateWithReports() {
      var state = getCurrentState.apply(this, arguments);
      if (state && typeof state === 'object') {
        // WHY: H5P.Column gives back the object it was opened with, so an older version's reports are replaced here.
        state[FIELD] = { version: version, tasks: Object.assign({}, column.saved, column.reports) };
      }
      return state;
    };
  }

  function buildColumn(self, args) {
    var column = { parent: null, tasks: [], reports: {}, saved: {}, opened: false, answered: false };
    var instance;
    building = column;
    try {
      instance = original.apply(self, args);
    } finally {
      building = null;
    }
    try {
      // WHY: Core puts the saved state on this same object before it calls the constructor, and `initialized` comes
      // when the activity stands. A piece that repeats its result while it is attached does not open the memory.
      remember(column, instance, args[4].previousState);
      h5p.externalDispatcher.on('initialized', function onInitialized() {
        column.opened = true;
      });
    } catch {
      // WHY: without the memory the Column still counts whole pieces only.
    }
    return instance;
  }

  h5p.newRunnable = function newRunnable(library, contentId, $attachTo, skipResize, extras) {
    if (window.H5PEditor) return original.apply(this, arguments);
    var column = building;
    if (!column && extras && extras.standalone && /^H5P\.Column /.test(String(library && library.library)))
      return buildColumn(this, arguments);
    var parent = extras && extras.parent;
    // WHY: a Column's constructor makes its own pieces first; what a piece makes names that piece as its parent.
    if (column && parent && !column.parent) column.parent = parent;
    var piece = original.apply(this, arguments);
    if (column && parent && column.parent === parent) watch(column, piece);
    return piece;
  };
})();
