/**
 * editorTexts — gives H5P's editor HVL's texts for its own words (`H5PEditor.language.core`) in the author's
 * interface language, from the integration object the editor page carries (`hvlEditorTexts`), HVL's text for two
 * words the editor writes in its program code (D-171), and a name to the button that closes a message on the upload tab.
 *
 * Why: D-166 (H5P-008). The pinned editor's `language/nn.js` leaves most of its texts English or Bokmål, and its files
 *      cannot be edited (D-027). Lumi loads the editor's language file before the theme's scripts, and H5P's editor
 *      reads a text only when it builds a part of the form, so replacing the texts when this file runs is in time.
 *      Two words are in no language file: the type list's search field, which the hub client takes from the editor's
 *      word list when it is there, and the name of the metadata form's last group, written in place (D-171).
 *      The hub client names the close button of its messages by the key `Close`, and every language file has only
 *      `close`, so a screen reader says «Key not found in dictionary: Close» in every language (D-245).
 * Spec: H5P-008
 * Invariants:
 *   - Replaces only a key the loaded editor has as a text of its own (`core[key]` a string); every other key, and
 *     every content type's texts, stay as they are. The keys it adds are
 *     `contentTypeSearchCreatePlaceholder` and `Close`; `Close` is the editor's own word for closing, `close`.
 *   - Renames only a group the editor builds with the name `additionals` and the label «Additional information»
 *     (h5peditor-metadata.js); every other group gets the field it is given. The group widget stays the same widget.
 *   - Texts come only from the editor page's integration object, checked by the server's content loader: plain text
 *     with the placeholders of the English (D-166). This script writes them into data, never into the page.
 *   - Does nothing in a document without H5P's editor (the player). Without texts (an English author) it adds only
 *     `Close`.
 *   - A static same-origin file with no inline code and no eval (D-070 strict policy); never throws into H5P.
 * Collaborators: apps/server/src/h5p/h5pAssets.ts (loads it after the editor's language file),
 *   apps/server/src/h5p/render/editorIntegration.ts (`hvlEditorTexts`),
 *   apps/server/src/learningDesign/content/editorTextsContent.ts (the texts and their rules),
 *   apps/server/src/learningDesign/content/programTexts.ts (the two words in the editor's program code).
 * Tests: packages/hvl-h5p-theme/test/editorTexts.test.ts, apps/server/test/h5p/editorTexts.browser.int.test.ts,
 *   apps/server/test/h5p/editorFieldTexts.browser.int.test.ts
 */
(function hvlEditorTexts() {
  'use strict';
  var SEARCH_KEY = 'contentTypeSearchCreatePlaceholder';

  /** Gives the metadata form's `additionals` group HVL's name, through H5P's own group widget. */
  function nameAdditionalInformation(editor, name) {
    var widgets = editor.widgets;
    var Group = widgets && widgets.group;
    if (typeof name !== 'string' || typeof Group !== 'function') return;
    var Named = function (parent, field, params, setValue) {
      var own = field && field.name === 'additionals' && field.label === 'Additional information';
      return Group.call(
        this,
        parent,
        own ? Object.assign({}, field, { label: name }) : field,
        params,
        setValue,
      );
    };
    // WHY: the same prototype, so a group made through it is still H5P's group widget.
    Named.prototype = Group.prototype;
    widgets.group = Named;
  }

  /** Replaces the editor's words with HVL's, and gives it the two its program code writes. */
  function giveTexts(editor, core, hvl) {
    var texts = hvl.core || {};
    Object.keys(texts).forEach(function replace(key) {
      var own = Object.prototype.hasOwnProperty.call(core, key) && typeof core[key] === 'string';
      if (own && typeof texts[key] === 'string') core[key] = texts[key];
    });
    var program = hvl.program || {};
    var search = program[SEARCH_KEY];
    // WHY: the type list falls back to its own English when the editor's word list lacks the key (D-171).
    if (typeof search === 'string' && !Object.prototype.hasOwnProperty.call(core, SEARCH_KEY))
      core[SEARCH_KEY] = search;
    nameAdditionalInformation(editor, program.metadataAdditionalInformation);
  }

  try {
    var editor = window.H5PEditor;
    var core = editor && editor.language && editor.language.core;
    var integration = window.H5PIntegration;
    var hvl = integration && integration.hvlEditorTexts;
    if (!core) return;
    if (hvl) giveTexts(editor, core, hvl);
    // UPSTREAM: https://github.com/h5p/h5p-editor-php-library/blob/ab2daa18bd61b19e7f8729e22eec88f3b637a868/scripts/h5p-hub-client.js
    // Remove these lines when the pinned hub client asks for `close`, or the editor's language files have `Close`.
    // A11Y: the name of a button (WCAG 4.1.2); after HVL's texts, so it is the word the author reads elsewhere.
    if (typeof core.close === 'string' && !Object.prototype.hasOwnProperty.call(core, 'Close'))
      core.Close = core.close;
  } catch {
    // WHY: a text must never break H5P's editor; a key it cannot set keeps the editor's own text.
  }
})();
