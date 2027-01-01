/**
 * sendAnswersLine — under each «Interaktiv video» (H5P.InteractiveVideo) that a «Kolonne» (H5P.Column) still waits
 * for, says that the learner must send in the video's answers, where that button is, and that the activity is not
 * finished before.
 *
 * Why: PROD-020 (D-243). A Kolonne sends its score when every piece it counts as a task has reported, and a video
 *      reports only when the learner chooses «Send inn svar» (Submit Answers) in it. Only the video itself says so,
 *      behind the star in its bar. A learner who misses it gets no score for the whole page and sees no reason why.
 * Spec: PROD-020, UD-010, UD-012, LTI-012
 * Invariants:
 *   - Draws only what ./columnResults.js says: a line under a video the Kolonne counts until that video has reported, in
 *     this visit or an earlier one. A video the Kolonne does not count gets no line.
 *   - Only in the player document that holds the activity: never in H5P's editor or in Core's own iframes.
 *   - No line before the video has its star and its submit screen, which it makes when its clip has loaded. So a clip
 *     that cannot be loaded gives no line about a button that is not there, and a video sent in before a break shows
 *     none while its clip loads: its whole maximum, by which a saved report is known, is there before its star is. Only
 *     in InteractiveVideo 1.27, with a Panopto clip that asks for a login first, can the star be there before it.
 *   - A11Y: the star is named too, by the name a screen reader gives it, so the line does not rest on its shape (WCAG
 *     1.3.3). Without a name for the button or the star there is no line.
 *   - The button's name is the text the video puts on its button, as plain text. Each name carries the content's
 *     language, or English where the activity holds no text and H5P's own default is shown.
 *     SECURITY: it is parsed in an inert document (`DOMParser`: nothing in it runs or loads), and every word the line
 *     holds goes in with `textContent` or as a text node.
 *   - PRIVACY: sends, stores and logs nothing.
 *   - A11Y: the line is page content right after the video, with no live region and no change of focus: it is there from
 *     when the video stands. An icon and words, never colour alone. It carries the interface language (`<html lang>`).
 *   - Draws in a timer of its own, never inside an H5P event, and asks H5P to resize only when a line came or went, so
 *     that the frame fits. Never throws into H5P's code. A static same-origin file with no inline code (D-070).
 * Collaborators: ./columnResults.js (`hvliColumnResults.tasks()`; loaded before this file), H5P.InteractiveVideo 1.27
 *   and 1.28 (`controls`, `endscreen`, `$star`), ../scripts/sendAnswersTexts.mjs (its words and look),
 *   apps/server/src/h5p/h5pAssets.ts (loads it into player and editor documents).
 * Tests: packages/hvl-h5p-theme/test/sendAnswersLine.test.ts, packages/hvl-h5p-theme/test/sendAnswersButton.test.ts,
 *   apps/server/test/h5p/sendAnswersLine.browser.int.test.ts, apps/server/a11y/sendAnswersLine.a11y.test.ts
 */
(function hvlSendAnswersLine() {
  'use strict';
  var SVG = 'http://www.w3.org/2000/svg';
  var h5p = window.H5P;
  var column = window.hvliColumnResults;
  var dispatcher = h5p && h5p.externalDispatcher;
  var frame;
  try {
    frame = window.frameElement;
  } catch {
    // WHY: an old browser throws for a cross-origin parent (Canvas); that parent is no Core iframe either.
  }
  if (frame && frame.classList && frame.classList.contains('h5p-iframe')) return;
  if (window.hvlSendAnswersLineStarted || window.H5PEditor) return;
  if (!column || typeof column.tasks !== 'function' || !dispatcher || typeof dispatcher.on !== 'function')
    return;
  window.hvlSendAnswersLineStarted = true;
  /** Video → its line, while one shows. */
  var lines = new Map();
  var planned = false;

  /** The videos the Kolonne counts, and whether each has reported. */
  function videos() {
    return column.tasks().filter(function isVideo(task) {
      var info = task.piece && task.piece.libraryInfo;
      return !!info && info.machineName === 'H5P.InteractiveVideo';
    });
  }

  /** Whether the video has made its submit screen and the star that opens it. */
  function hasStar(video) {
    return !!video.endscreen && !!video.$star && !!video.$star[0];
  }

  /** The text on the video's button, and whether the activity itself holds it. */
  function buttonOf(video) {
    var own = (video.l10n || {}).endcardSubmitButton;
    var screen = (video.endscreen.l10n || {}).submitButton;
    var html = typeof screen === 'string' ? screen : typeof own === 'string' ? own : 'Submit Answers';
    // SECURITY: an inert document: its scripts never run and its images never load; only text leaves it.
    var parsed = new DOMParser().parseFromString(html, 'text/html');
    parsed.querySelectorAll('script, style, noscript').forEach(function drop(node) {
      node.remove();
    });
    return { words: parsed.body.textContent || '', isDefault: typeof own !== 'string' };
  }

  /** A name from the video as an element, marked with its language where that differs from the page's. */
  function nameElement(words, language, pageLanguage) {
    var name = document.createElement('span');
    name.textContent = words.replace(/\s+/g, ' ').trim();
    if (language && language !== pageLanguage) name.setAttribute('lang', language);
    return name;
  }

  /** The information icon: a circle with an «i». */
  function icon() {
    var svg = document.createElementNS(SVG, 'svg');
    var look = { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false', fill: 'none' };
    Object.assign(look, { stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round' });
    Object.keys(look).forEach(function set(name) {
      svg.setAttribute(name, look[name]);
    });
    ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18', 'M12 11v5.5', 'M12 7.5v.01'].forEach(function draw(d) {
      var path = document.createElementNS(SVG, 'path');
      path.setAttribute('d', d);
      svg.appendChild(path);
    });
    return svg;
  }

  /** The line for a video, or null when its words, the button's name or the star's name are missing. */
  function makeLine(video) {
    var root = document.documentElement;
    var pageLanguage = root.getAttribute('lang') || '';
    var property = window.getComputedStyle(root).getPropertyValue('--hvl-send-answers-line').trim();
    var parts = property.replace(/^(['"])(.*)\1$/, '$2').split(/\{(button|star)\}/);
    var content = video.$star[0].closest('.h5p-content');
    var language = content && content.getAttribute('lang');
    var button = buttonOf(video);
    var star = video.$star[0].querySelector('[aria-label]');
    var starWords = (star && star.getAttribute('aria-label')) || '';
    var starText = ((video.params || {}).l10n || {}).summary;
    // WHY: an activity that holds no text for the button or the star shows the library's default, which is English.
    var names = {
      button: nameElement(button.words, button.isDefault ? 'en' : language, pageLanguage),
      star: nameElement(starWords, typeof starText === 'string' ? language : 'en', pageLanguage),
    };
    if (parts.length !== 5 || !names.button.textContent || !names.star.textContent) return null;
    var text = document.createElement('p');
    text.append(parts[0], names[parts[1]], parts[2], names[parts[3]], parts[4]);
    var line = document.createElement('div');
    line.className = 'hvl-send-answers';
    if (pageLanguage) line.setAttribute('lang', pageLanguage);
    line.append(icon(), text);
    return line;
  }

  /** Puts a line under each video that waits and takes away the others; tells whether anything changed. */
  function draw() {
    var changed = false;
    videos().forEach(function each(task) {
      var video = task.piece;
      var line = lines.get(video);
      var waits = !task.reported && hasStar(video);
      if (waits === !!line) return;
      if (line) {
        line.remove();
        lines.delete(video);
      } else {
        var place = video.$star[0].closest('.h5p-column-content');
        line = place && makeLine(video);
        if (!line) return;
        place.after(line);
        lines.set(video, line);
      }
      changed = true;
    });
    return changed;
  }

  function plan() {
    if (planned) return;
    planned = true;
    window.setTimeout(function drawAndResize() {
      planned = false;
      try {
        if (!draw() || typeof h5p.trigger !== 'function' || !Array.isArray(h5p.instances)) return;
        h5p.instances.forEach(function resize(instance) {
          h5p.trigger(instance, 'resize');
        });
      } catch {
        // WHY: nothing this line does may stop the activity.
      }
    }, 0);
  }

  dispatcher.on('xAPI', plan);
  dispatcher.on('initialized', function onInitialized() {
    try {
      videos().forEach(function listen(task) {
        // WHY: the video raises `controls` when it has made its star, always after H5P's `initialized`.
        task.piece.on('controls', plan);
      });
    } catch {
      // WHY: without the line the activity runs as it is.
    }
  });
})();
