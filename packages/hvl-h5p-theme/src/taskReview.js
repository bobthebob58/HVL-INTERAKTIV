/**
 * taskReview — under a finished activity, shows the list «Ting å sjå på att» of the tasks the student did not get
 * quite right, named by their questions, or the line that every task was right; a status region says one sentence
 * when it changes.
 *
 * Why: PROD-019 (D-200). An activity of several tasks ends differently in each H5P type, and none gathers what went
 *      wrong, so a student has to page back to find it. H5P already reports each answer and the activity's end as
 *      xAPI events in the player document (H5P-009); this script listens there, for every viewer, and draws a short
 *      study aid under the activity: no score, no grade. What the list holds is decided by ./taskReviewTasks.js.
 * Spec: PROD-019, UD-003, UD-010, H5P-009
 * Invariants:
 *   - Starts once, while it is evaluated, only in the player document of one activity whose main type is a Kolonne,
 *     Spørsmålssett, Kurspresentasjon, Interaktiv bok or Interaktiv video: never in Core's iframes (`h5p-iframe`), in
 *     H5P's editor or on a page without one `cid-` entry. A Forgreina scenario has no right or wrong to list.
 *   - PRIVACY: reads H5P's events only; sends, stores and logs nothing (DATA-012 unchanged).
 *   - SECURITY: every word it writes goes in with `textContent` or as a text node; the task names are plain text.
 *   - The box sits right after the activity's container and carries the interface language (`<html lang>`); its own
 *     words come from its custom properties (../scripts/taskReviewTexts.mjs, per `:lang()`); the list of task names
 *     carries the content's language (UD-010).
 *   - A11Y: an icon and words, never colour alone (UD-003). A finish that changes nothing leaves the page and the
 *     status region as they were. After a change, H5P is asked to resize, so the frame fits the list.
 *   - A static same-origin file with no inline code and no eval (D-070); never throws into H5P.
 * Collaborators: ./taskReviewTasks.js (loaded before it; given each statement with the instance that raised it),
 *   ./xapiSingleChoiceSet.js (read by those rules), apps/server/src/h5p/h5pAssets.ts (loads them into player and
 *   editor documents), ../scripts/taskReviewTexts.mjs (its words and look).
 * Tests: packages/hvl-h5p-theme/test/taskReview.test.ts, packages/hvl-h5p-theme/test/taskReviewNames.test.ts,
 *   packages/hvl-h5p-theme/test/taskReviewGuards.test.ts, packages/hvl-h5p-theme/test/taskReviewWrongTasks.test.ts,
 *   packages/hvl-h5p-theme/test/taskReviewSingleChoiceSet.test.ts, apps/server/test/h5p/taskReview.browser.int.test.ts,
 *   apps/server/test/h5p/taskReviewSingleChoiceSet.browser.int.test.ts, apps/server/a11y/taskReview.a11y.test.ts
 */
(function hvlTaskReview() {
  'use strict';
  var TYPES = [
    'H5P.Column',
    'H5P.QuestionSet',
    'H5P.CoursePresentation',
    'H5P.InteractiveBook',
    'H5P.InteractiveVideo',
  ];
  var SVG = 'http://www.w3.org/2000/svg';

  var frame;
  try {
    frame = window.frameElement;
  } catch {
    // WHY: an old browser throws for a cross-origin parent (Canvas); that parent is no Core iframe either.
  }
  if (frame && frame.classList && frame.classList.contains('h5p-iframe')) return;
  var h5p = window.H5P;
  var dispatcher = h5p && h5p.externalDispatcher;
  var rules = window.hvlTaskReviewTasks;
  if (
    window.hvlTaskReviewStarted ||
    window.H5PEditor ||
    !rules ||
    !dispatcher ||
    typeof dispatcher.on !== 'function'
  )
    return;
  // WHY: Core marks its own iframes so; their events reach the copy in the document that holds them.
  if (h5p.isFramed && h5p.externalEmbed === false) return;
  var contents = (window.H5PIntegration || {}).contents || {};
  var keys = Object.keys(contents).filter(function isContent(key) {
    return key.indexOf('cid-') === 0;
  });
  var content = keys.length === 1 ? contents[keys[0]] || {} : {};
  if (TYPES.indexOf(String(content.library).split(' ')[0]) < 0) return;
  window.hvlTaskReviewStarted = true;
  var answers = rules.record(
    typeof content.url === 'string' && content.url !== '' ? content.url : keys[0].slice(4),
  );
  var shown = 'none';
  var box = null;
  var region = null;
  var turn = 0;

  /** The words a custom property of the box holds (a quoted CSS string), or ''. */
  function words(property) {
    var value = window.getComputedStyle(box).getPropertyValue(property).trim();
    return value.replace(/^(['"])(.*)\1$/, '$2');
  }

  function icon() {
    var svg = document.createElementNS(SVG, 'svg');
    var attributes = [
      ['viewBox', '0 0 24 24'],
      ['aria-hidden', 'true'],
      ['focusable', 'false'],
      ['fill', 'none'],
      ['stroke', 'currentColor'],
      ['stroke-width', '2.5'],
      ['stroke-linecap', 'round'],
      ['stroke-linejoin', 'round'],
    ];
    attributes.forEach(function set(pair) {
      svg.setAttribute(pair[0], pair[1]);
    });
    ['M3 12a9 9 0 1 0 3-6.7', 'M3 4v5h5'].forEach(function draw(d) {
      var path = document.createElementNS(SVG, 'path');
      path.setAttribute('d', d);
      svg.appendChild(path);
    });
    return svg;
  }

  /** The list's box under the activity, made at first use, or null without an activity. */
  function boxUnderActivity() {
    if (box && box.isConnected) return box;
    var activity = document.querySelector('.h5p-content');
    if (!activity) return null;
    box = document.createElement('section');
    box.className = 'hvl-review';
    var language = document.documentElement.getAttribute('lang');
    if (language) box.setAttribute('lang', language);
    var container = Array.from(activity.children).find(function isContainer(child) {
      return child.classList.contains('h5p-container');
    });
    if (container) container.after(box);
    else activity.appendChild(box);
    return box;
  }

  /** Draws the list, the one line or nothing; gives back the sentence to say. */
  function draw(outcome) {
    var heading = words('--hvl-review-heading');
    var line = words(outcome.state === 'list' ? '--hvl-review-intro' : '--hvl-review-all-right');
    box.replaceChildren();
    box.hidden = outcome.state === 'none' || heading === '' || line === '';
    if (box.hidden) return '';
    var title = document.createElement('h2');
    title.append(icon(), heading);
    var paragraph = document.createElement('p');
    paragraph.textContent = line;
    box.append(title, paragraph);
    if (outcome.state !== 'list') return line;
    var list = document.createElement('ul');
    var language = document.querySelector('.h5p-content').getAttribute('lang');
    if (language) list.setAttribute('lang', language);
    outcome.names.forEach(function add(name) {
      var item = document.createElement('li');
      item.textContent = name;
      list.appendChild(item);
    });
    box.appendChild(list);
    return words('--hvl-review-list-shown');
  }

  function makeRegion() {
    if (region || !document.body) return;
    region = document.createElement('div');
    region.className = 'hvl-review-announcer';
    region.setAttribute('role', 'status');
    document.body.appendChild(region);
  }

  /** Says `sentence` in the status region a moment after emptying it, so a repeated sentence is said again. */
  function say(sentence) {
    makeRegion();
    if (!region) return;
    turn += 1;
    var mine = turn;
    region.textContent = '';
    if (!sentence) return;
    window.setTimeout(function fill() {
      if (mine === turn) region.textContent = sentence;
    }, 100);
  }

  function show(outcome) {
    var state = [outcome.state].concat(outcome.names).join('\n');
    if (state === shown || !boxUnderActivity()) return;
    shown = state;
    say(draw(outcome));
    if (typeof h5p.trigger === 'function' && Array.isArray(h5p.instances)) {
      h5p.instances.forEach(function resize(instance) {
        h5p.trigger(instance, 'resize');
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', makeRegion);
  else makeRegion();

  // WHY: H5P calls the listener on the instance that raised the statement; the rules judge a Single Choice Set by it.
  dispatcher.on('xAPI', function onStatement(event) {
    try {
      var data = event && typeof event === 'object' ? event.data : undefined;
      var outcome = window.H5PEditor
        ? null
        : answers.read(data && typeof data === 'object' ? data.statement : null, this);
      if (outcome) show(outcome);
    } catch {
      // WHY: nothing this list does may stop the activity.
    }
  });
})();
