/**
 * playerTexts — gives the message a learner gets when an activity has changed HVL's heading and button in the
 * learner's language, from the integration object the player page carries (`hvlPlayerTexts`).
 *
 * Why: D-171 (H5P-008). H5P core writes the heading «Data Reset» and the button «OK» of that message in its program
 *      code (h5p.js, `H5P.Dialog('content-user-data-reset', …)`), not in its word list, and its files cannot be edited
 *      (D-027). The message is built after the page has loaded, through `H5P.Dialog`, so wrapping it here is in time.
 * Spec: H5P-008
 * Invariants:
 *   - Changes only the dialog named `content-user-data-reset`, and in it only the heading «Data Reset» and the button
 *     word «OK»; every other dialog gets what it is called with. `H5P.Dialog` stays the same widget.
 *   - Texts come only from the player page's integration object, checked by the server's content loader: plain text
 *     with no `<`, `>`, `&`, `"`, `'` or `` ` `` (D-166), since H5P joins them into the dialog's markup.
 *   - Does nothing in a document without H5P's dialog or without texts (an English learner).
 *   - A static same-origin file with no inline code and no eval (D-070 strict policy); never throws into H5P.
 * Collaborators: apps/server/src/h5p/h5pAssets.ts (loads it after H5P core), apps/server/src/h5p/playerTexts.ts
 *   (`hvlPlayerTexts`), apps/server/src/learningDesign/content/programTexts.ts (the two words).
 * Tests: packages/hvl-h5p-theme/test/playerTexts.test.ts,
 *   apps/server/test/learningDesign/safeEditing/learnerStateAfterEdit.browser.int.test.ts
 */
(function hvlPlayerTexts() {
  'use strict';
  var OK_BUTTON = 'role="button">OK</div>';
  try {
    var h5p = window.H5P;
    var Dialog = h5p && h5p.Dialog;
    var integration = window.H5PIntegration;
    var texts = integration && integration.hvlPlayerTexts;
    if (!texts || typeof Dialog !== 'function') return;
    var heading = typeof texts.contentChangedTitle === 'string' ? texts.contentChangedTitle : undefined;
    var ok = typeof texts.contentChangedOk === 'string' ? texts.contentChangedOk : undefined;
    var Named = function (name, title, content, $element, $returnElement) {
      if (name === 'content-user-data-reset') {
        if (heading !== undefined && title === 'Data Reset') title = heading;
        if (ok !== undefined && typeof content === 'string')
          // WHY: a function, so a «$» in HVL's text is never read as a replacement pattern.
          content = content.replace(OK_BUTTON, function okButton() {
            return 'role="button">' + ok + '</div>';
          });
      }
      return Dialog.call(this, name, title, content, $element, $returnElement);
    };
    // WHY: the same prototype, so a dialog made through it is still H5P's dialog.
    Named.prototype = Dialog.prototype;
    h5p.Dialog = Named;
  } catch {
    // WHY: a text must never break H5P's player; the message keeps H5P's own words.
  }
})();
