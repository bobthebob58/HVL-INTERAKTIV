/**
 * editorTexts — gives H5P's editor HVL's texts for its own words (`H5PEditor.language.core`) in the author's
 * interface language, from the integration object the editor page carries (`hvlEditorTexts`).
 *
 * Why: D-166 (H5P-008). The pinned editor's `language/nn.js` leaves most of its texts English or Bokmål, and its files
 *      cannot be edited (D-027). Lumi loads the editor's language file before the theme's scripts, and H5P's editor
 *      reads a text only when it builds a part of the form, so replacing the texts when this file runs is in time.
 * Spec: H5P-008
 * Invariants:
 *   - Replaces only a key the loaded editor has as a text of its own (`core[key]` a string); every other key, and
 *     every content type's texts, stay as they are.
 *   - Texts come only from the editor page's integration object, checked by the server's content loader: plain text
 *     with the placeholders of the English (D-166). This script writes them into a data object, never into the page.
 *   - Does nothing in a document without H5P's editor (the player) or without texts (an English author).
 *   - A static same-origin file with no inline code and no eval (D-070 strict policy); never throws into H5P.
 * Collaborators: apps/server/src/h5p/h5pAssets.ts (loads it after the editor's language file),
 *   apps/server/src/h5p/render/editorIntegration.ts (`hvlEditorTexts`),
 *   apps/server/src/learningDesign/content/editorTextsContent.ts (the texts and their rules).
 * Tests: packages/hvl-h5p-theme/test/editorTexts.test.ts, apps/server/test/h5p/editorTexts.browser.int.test.ts
 */
(function hvlEditorTexts() {
  'use strict';
  try {
    var editor = window.H5PEditor;
    var core = editor && editor.language && editor.language.core;
    var integration = window.H5PIntegration;
    var texts = integration && integration.hvlEditorTexts && integration.hvlEditorTexts.core;
    if (!core || !texts) return;
    Object.keys(texts).forEach(function replace(key) {
      var own = Object.prototype.hasOwnProperty.call(core, key) && typeof core[key] === 'string';
      if (own && typeof texts[key] === 'string') core[key] = texts[key];
    });
  } catch {
    // WHY: a text must never break H5P's editor; a key it cannot set keeps the editor's own text.
  }
})();
