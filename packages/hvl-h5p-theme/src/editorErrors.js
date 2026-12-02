/**
 * editorErrors — marks the message boxes of H5P's editor with the interface language and has a status region of its
 * own say each new message once, «Feil: …», when it appears.
 *
 * Why: D-158 (UD-013). H5P's editor writes what is wrong with a field into the field's `.h5p-errors` box (the
 *      core editor's unknown-library message into `.libwrap.errors`; InteractiveVideo shows a time conflict by
 *      un-hiding `.h5peditor-conflicting-time-msg`), as red text that no screen reader announces (WCAG 4.1.3). H5P
 *      checks every field again on «Lagre» and «Kopier», emptying and refilling each box with the same message, so
 *      a live region on the boxes would repeat every message the author has heard. The region here says a message
 *      only when a visible box shows text it has not said for that box. The editor's frame carries the activity's
 *      language, the messages the interface language: the language of the page that holds the frame (UD-010). With
 *      the box marked, the generated `:lang()` rules (../dist/hvl-feedback-prefixes.css) draw «✗ Feil:» or
 *      «✗ Error:» and give the label the region reads back.
 * Spec: UD-013, UD-010
 * Invariants:
 *   - H5P's boxes get `lang` from this script and nothing else (./editorErrorLinks.js gives a box an `id`, D-165): H5P
 *     decides that a field is valid when its box has no children or HTML. The one node the script adds is its own
 *     region, at the end of the frame's body, outside H5P's markup, and only in a document that holds H5P's editor
 *     (`.h5peditor`): a learner's player document gets none (D-191).
 *   - `lang` is one of the interface languages (nn, nb, en), read once from the page that holds the frame (this page
 *     when it is not framed); when that page cannot be read (another origin) or has another language, it is left.
 *   - A box's message is said once: again only after the box was empty or hidden, or when its text changed.
 *   - The region holds no text of its own: the label comes from the box's `--hvl-editor-error-label` (the locales).
 *   - Idempotent: an attribute is written only when it differs; a second copy of the script does nothing.
 *   - A static same-origin file with no inline code and no eval (D-070 strict policy); never throws into H5P.
 * Collaborators: apps/server/src/h5p/h5pAssets.ts (loads it into player and editor documents),
 *   ../scripts/editorErrorPrefix.mjs (the prefix, the label and the region's hidden style), ./a11yEditorRepairs.js,
 *   ./editorErrorLinks.js (links each field to its message).
 * Tests: packages/hvl-h5p-theme/test/editorErrors.test.ts, apps/server/test/h5p/editorErrors.browser.int.test.ts
 */
(function hvlEditorErrors() {
  'use strict';
  if (window.hvlEditorErrorsStarted) return;
  window.hvlEditorErrorsStarted = true;

  var BOXES = '.h5p-errors, .libwrap.errors, .h5peditor-conflicting-time-msg';
  var INTERFACE_LANGUAGES = ['nn', 'nb', 'en'];
  var language = interfaceLanguage();
  var said = new WeakMap();
  var region = null;

  /** The language of the page that holds this frame, when it is one of the interface languages; otherwise null. */
  function interfaceLanguage() {
    try {
      var lang = window.parent.document.documentElement.getAttribute('lang');
      return INTERFACE_LANGUAGES.indexOf(lang) === -1 ? null : lang;
    } catch {
      // WHY: a page on another origin (the player inside Canvas) cannot be read; it holds no editor messages.
      return null;
    }
  }

  function set(element, name, value) {
    if (element.getAttribute(name) !== value) element.setAttribute(name, value);
  }

  /**
   * The status region, made once, before any message: a region made together with its text is often not read. Only a
   * document that holds H5P's editor gets one; the script is loaded into player documents too (D-191).
   */
  function statusRegion() {
    if (region && region.isConnected) return region;
    if (!document.body || !document.querySelector('.h5peditor')) return null;
    region = document.createElement('div');
    region.className = 'hvl-editor-announcer';
    region.setAttribute('role', 'status');
    if (language) region.setAttribute('lang', language);
    document.body.appendChild(region);
    return region;
  }

  /** The label the CSS draws for this box («Feil:»), from its custom property (a quoted CSS string). */
  function labelOf(box) {
    var value = window.getComputedStyle(box).getPropertyValue('--hvl-editor-error-label').trim();
    return value.replace(/^(['"])(.*)\1$/, '$2');
  }

  function shown(box) {
    return typeof box.checkVisibility !== 'function' || box.checkVisibility();
  }

  /** The box's text when it is new to the author, else null; forgets a box that is empty or hidden. */
  function newMessage(box) {
    var text = box.textContent.replace(/\s+/g, ' ').trim();
    if (!text || !shown(box)) {
      said.delete(box);
      return null;
    }
    if (said.get(box) === text) return null;
    said.set(box, text);
    var label = labelOf(box);
    return label ? label + ' ' + text : text;
  }

  function boxesOf(records) {
    var boxes = new Set();
    records.forEach(function each(record) {
      var target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
      var box = target && target.closest(BOXES);
      if (box) boxes.add(box);
      record.addedNodes.forEach(function added(node) {
        if (node.nodeType !== 1) return;
        if (node.matches(BOXES)) boxes.add(node);
        node.querySelectorAll(BOXES).forEach(function inner(found) {
          boxes.add(found);
        });
      });
    });
    return boxes;
  }

  function onChange(records) {
    try {
      var lines = [];
      boxesOf(records).forEach(function check(box) {
        if (language) set(box, 'lang', language);
        var line = newMessage(box);
        if (line) lines.push(line);
      });
      var status = statusRegion();
      if (!status || lines.length === 0) return;
      // A11Y: new paragraphs, so a message equal to the last one said is still read (D-158).
      status.replaceChildren.apply(
        status,
        lines.map(function paragraph(line) {
          var p = document.createElement('p');
          p.textContent = line;
          return p;
        }),
      );
    } catch {
      // WHY: marking must never break H5P; a box it misses keeps H5P's own markup.
    }
  }

  // WHY: H5P builds the fields long after this file runs, and InteractiveVideo shows its time conflict by a class.
  // The region's own changes match no box, and the attributes written are not observed, so nothing feeds itself.
  new MutationObserver(onChange).observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['class'],
  });
  document.addEventListener('DOMContentLoaded', statusRegion);
  if (document.readyState !== 'loading') statusRegion();
})();
