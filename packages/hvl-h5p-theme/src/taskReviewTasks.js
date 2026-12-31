/**
 * taskReviewTasks — the rules of the list «Ting å sjå på att» (D-200) for H5P's statements: when the activity itself
 * ends, which answers are tasks, a task's name from its question as plain text, and what the list shows at the end.
 *
 * Why: PROD-019. ./taskReview.js draws the list under the activity; these rules decide what it holds, from the xAPI
 *      statements H5P raises in the player document (H5P-009). They are kept apart from the drawing, so that each
 *      file has one job and the rules are tested on P1's recorded statements.
 * Spec: PROD-019, H5P-009
 * Invariants:
 *   - The activity's end is its own `completed`, by the root test of ./xapiStatements.js (`isRoot`): the content ID, no
 *     sub-content extension, no parent. It is repeated here, as that file loads only for learners, and a test holds the
 *     two together.
 *   - A task is an `answered` of a piece of this activity (`<url>?subContentId=`) with a maximum above 0, kept in the
 *     order first answered, with its latest score. A piece named as another's parent holds tasks and is not listed.
 *   - A Single Choice Set's question is judged by the set's own record (./xapiSingleChoiceSet.js, D-151, D-209): its
 *     statement scores the place on screen of a shuffled alternative. Every other answer, and every answer when that
 *     global is missing or cannot read the set, is judged by the score as written.
 *   - At the end: the wrong tasks that have a name; else «Alt var rett» when no task is wrong and the activity's score
 *     is full, or it has none and a task was answered; else nothing. A «Kolonne» sends a score that leaves out the
 *     pieces that cannot report one, such as a video without a submit screen, so there the line also needs that
 *     the Kolonne's own maximum, which counts every piece, is not above the maximum it sent. When that cannot be
 *     read, the score as sent decides.
 *   - A name is the first part of the question (an element or text, never a comment) that holds text, its lines and
 *     blocks parted by a space, spaces collapsed, cut before 160 characters at a space and ended with «…»; without a
 *     question, the task's title.
 *     SECURITY: either is parsed in an inert document (`DOMParser`: nothing in it runs or loads), scripts, styles and
 *     `noscript` give no text, and only text leaves it.
 *   - Keeps only its own record of answers, in memory; never throws on any value. Defined once per window, as a
 *     read-only global, before ./taskReview.js reads it.
 * Collaborators: ./taskReview.js (the only reader; loaded after this file; hands on the raising instance),
 *   ./xapiSingleChoiceSet.js (the set's correction; loaded before this file), ./xapiStatements.js (the root test it
 *   repeats), apps/server/src/h5p/h5pAssets.ts (loads all three).
 * Tests: packages/hvl-h5p-theme/test/taskReview.test.ts, packages/hvl-h5p-theme/test/taskReviewNames.test.ts,
 *   packages/hvl-h5p-theme/test/taskReviewRoot.test.ts, packages/hvl-h5p-theme/test/taskReviewGuards.test.ts,
 *   packages/hvl-h5p-theme/test/taskReviewWrongTasks.test.ts,
 *   packages/hvl-h5p-theme/test/taskReviewSingleChoiceSet.test.ts,
 *   apps/server/test/h5p/taskReviewSingleChoiceSet.browser.int.test.ts,
 *   packages/hvl-h5p-theme/test/taskReviewLeftOut.test.ts,
 *   apps/server/test/h5p/videoWithoutSubmitScreen.browser.int.test.ts
 */
(function hvlTaskReviewTasks() {
  'use strict';
  if (window.hvlTaskReviewTasks) return;
  var VERBS = 'http://adlnet.gov/expapi/verbs/';
  var SUBCONTENT_ID = 'http://h5p.org/x-api/h5p-subContentId';
  var NAME_MAX = 160;
  var BLOCKS =
    'p, div, li, ul, ol, dl, dt, dd, h1, h2, h3, h4, h5, h6, blockquote, pre, table, tr, td, th, caption, ' +
    'section, article, aside, header, footer, figure, figcaption, address, hr';

  function field(value, key) {
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? value[key] : undefined;
  }

  function parentsOf(statement) {
    var list = field(field(field(statement, 'context'), 'contextActivities'), 'parent');
    return Array.isArray(list) ? list : [];
  }

  function scoreOf(statement) {
    var score = field(field(statement, 'result'), 'score');
    var raw = field(score, 'raw');
    var max = field(score, 'max');
    var valid =
      typeof raw === 'number' && isFinite(raw) && typeof max === 'number' && isFinite(max) && max > 0;
    return valid ? { raw: raw, max: max } : null;
  }

  /**
   * The score of an answer as the list judges it: for a Single Choice Set's question, by the set's own record of
   * the stored alternative chosen (./xapiSingleChoiceSet.js, raised by `source`), else as the statement says.
   */
  function judgedScore(statement, source) {
    var score = scoreOf(statement);
    var sets = window.hvliXapiSingleChoiceSet;
    if (!score || !sets || typeof sets.result !== 'function') return score;
    try {
      var extensions = field(field(field(statement, 'object'), 'definition'), 'extensions');
      var given = field(statement, 'result');
      var corrected = sets.result(given, source, field(extensions, SUBCONTENT_ID));
      // WHY: without the set's record the correction keeps no score; then the statement is all there is.
      return corrected === given ? score : scoreOf({ result: corrected }) || score;
    } catch {
      return score;
    }
  }

  /** A language map's text (H5P writes `en-US`), else its first text. */
  function textOf(map) {
    if (typeof map !== 'object' || map === null || Array.isArray(map)) return '';
    if (typeof map['en-US'] === 'string') return map['en-US'];
    var first = Object.keys(map).find(function isText(key) {
      return typeof map[key] === 'string';
    });
    return first === undefined ? '' : map[first];
  }

  /** Whether `source` is a «Kolonne» with points in a piece that the score it sent, of at most `sent`, leaves out. */
  function leavesPointsOut(source, sent) {
    if (field(field(source, 'libraryInfo'), 'machineName') !== 'H5P.Column') return false;
    try {
      return source.getMaxScore() > sent;
    } catch {
      return false;
    }
  }

  /** The first part of `html` that holds text, as plain text, cut before 160 characters at a space. */
  function plainText(html) {
    if (!html) return '';
    // SECURITY: an inert document: its scripts never run and its images never load; only text leaves it.
    var parsed = new DOMParser().parseFromString(html, 'text/html');
    // WHY: with no scripts, a `noscript`'s words are text; a `template`'s words never are, so it needs no rule.
    parsed.querySelectorAll('script, style, noscript').forEach(function drop(node) {
      node.remove();
    });
    // WHY: a line break and the end of a block part words on screen; `textContent` alone would join them.
    parsed.querySelectorAll('br').forEach(function space(node) {
      node.replaceWith(' ');
    });
    parsed.querySelectorAll(BLOCKS).forEach(function space(node) {
      node.after(' ');
    });
    // WHY: only elements and text hold what a person reads; a comment's words are notes, never the question.
    var nodes = Array.from(parsed.body ? parsed.body.childNodes : []).filter(function isRead(node) {
      return node.nodeType === 1 || node.nodeType === 3;
    });
    for (var i = 0; i < nodes.length; i += 1) {
      var text = (nodes[i].textContent || '').replace(/\s+/g, ' ').trim();
      if (text === '') continue;
      var chars = Array.from(text);
      if (chars.length <= NAME_MAX) return text;
      var head = chars.slice(0, NAME_MAX).join('');
      var space = head.lastIndexOf(' ');
      return (space > 0 ? head.slice(0, space) : head).trim() + '…';
    }
    return '';
  }

  /**
   * A record of one activity's answers.
   * @param {string} rootId - The activity's object ID (`H5PIntegration.contents[…].url`).
   * @returns {{read: function(unknown, unknown=): ({state: string, names: string[]} | null)}} `read` takes in one
   *   statement and the instance that raised it, and, at the activity's own `completed`, gives back what the list
   *   shows: `list` (with the names), `right` or `none`.
   */
  function record(rootId) {
    var tasks = new Map(); // object ID → { wrong, name }, in the order first answered
    var parents = new Set();

    function isRoot(statement) {
      var object = field(statement, 'object');
      var extensions = field(field(object, 'definition'), 'extensions');
      var noParent = parentsOf(statement).length === 0;
      return field(object, 'id') === rootId && field(extensions, SUBCONTENT_ID) === undefined && noParent;
    }

    function note(statement, source) {
      var object = field(statement, 'object');
      var id = field(object, 'id');
      var score = judgedScore(statement, source);
      if (typeof id !== 'string' || id.indexOf(rootId + '?subContentId=') !== 0 || !score) return;
      var definition = field(object, 'definition');
      var name =
        plainText(textOf(field(definition, 'description'))) || plainText(textOf(field(definition, 'name')));
      tasks.set(id, { wrong: score.raw < score.max, name: name });
    }

    function outcome(rootScore, source) {
      var names = [];
      var wrong = false;
      var answered = false;
      tasks.forEach(function count(task, id) {
        if (parents.has(id)) return;
        answered = true;
        wrong = wrong || task.wrong;
        if (task.wrong && task.name) names.push(task.name);
      });
      var full = rootScore ? rootScore.raw >= rootScore.max : answered;
      var right = !wrong && full && !leavesPointsOut(source, rootScore ? rootScore.max : 0);
      return { state: names.length > 0 ? 'list' : right ? 'right' : 'none', names: names };
    }

    return {
      read: function read(statement, source) {
        parentsOf(statement).forEach(function remember(parent) {
          var id = field(parent, 'id');
          if (typeof id === 'string' && id !== rootId) parents.add(id);
        });
        var verb = field(field(statement, 'verb'), 'id');
        if (verb === VERBS + 'completed' && isRoot(statement)) return outcome(scoreOf(statement), source);
        if (verb === VERBS + 'answered') note(statement, source);
        return null;
      },
    };
  }

  Object.defineProperty(window, 'hvlTaskReviewTasks', { value: Object.freeze({ record: record }) });
})();
