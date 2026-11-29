/**
 * editorErrors — gives every message box of H5P's editor (`.h5p-errors`) the interface language and a polite live
 * region, so its messages are read in their own language and announced when they appear.
 *
 * Why: D-158 (UD-013). H5P's editor writes what is wrong with a field into the field's `.h5p-errors` box, as red text
 *      that no screen reader announces (WCAG 4.1.3). The editor's frame carries the activity's language, while the
 *      messages are in the interface language: the language of the page that holds the frame (UD-010). With the box
 *      marked, the generated `:lang()` rules (../dist/hvl-feedback-prefixes.css) also draw «✗ Feil:» or «✗ Error:»
 *      in the language of the message.
 * Spec: UD-013, UD-010
 * Invariants:
 *   - Attribute-only: writes `lang` and `aria-live` on `.h5p-errors` and nothing else. H5P decides that a field is
 *     valid when its box has no children or HTML, so the script never adds a node or text.
 *   - `lang` is one of the interface languages (nn, nb, en), read from the page that holds the frame (this page when
 *     it is not framed); when that page cannot be read (another origin) or has another language, `lang` is left as
 *     it is.
 *   - Idempotent: an attribute is written only when it differs; a second copy of the script does nothing.
 *   - A static same-origin file with no inline code and no eval (D-070 strict policy); never throws into H5P.
 * Collaborators: apps/server/src/h5p/h5pAssets.ts (loads it into player and editor documents),
 *   ../scripts/editorErrorPrefix.mjs (the prefix it lets the CSS pick), ./a11yEditorRepairs.js (the same pattern).
 * Tests: packages/hvl-h5p-theme/test/editorErrors.test.ts, apps/server/test/h5p/editorErrors.browser.int.test.ts
 */
(function hvlEditorErrors() {
  'use strict';
  if (window.hvlEditorErrorsStarted) return;
  window.hvlEditorErrorsStarted = true;

  var INTERFACE_LANGUAGES = ['nn', 'nb', 'en'];
  var language = interfaceLanguage();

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

  function mark(box) {
    if (language) set(box, 'lang', language);
    // A11Y: polite, so a message is read after what the screen reader is saying; H5P checks a field when the user
    // leaves it, so the box changes once per check (D-158).
    set(box, 'aria-live', 'polite');
  }

  function markWithin(node) {
    if (node.nodeType !== 1) return;
    if (node.matches('.h5p-errors')) mark(node);
    var boxes = node.querySelectorAll('.h5p-errors');
    for (var i = 0; i < boxes.length; i += 1) mark(boxes[i]);
  }

  function markAdded(records) {
    try {
      records.forEach(function each(record) {
        record.addedNodes.forEach(markWithin);
      });
    } catch {
      // WHY: marking must never break H5P; a box it misses keeps H5P's own markup.
    }
  }

  // WHY: H5P builds the fields, and so their boxes, long after this file runs. Only added nodes are looked at, and
  // the attributes written are not observed, so the observer never feeds itself.
  new MutationObserver(markAdded).observe(document.documentElement, { subtree: true, childList: true });
  markWithin(document.documentElement);
})();
