/**
 * editorOutdated — the question to an author whose form is older than the stored activity, because somebody, or the
 * author in another tab, has saved it since: cancel, save anyway, or (in the portal) save the edit as a new version.
 *
 * Why: the save would replace the other version without a word, so the server refuses it with 409
 *      `hvl:content-outdated` until the author has chosen (D-248). In Canvas, which has no «Lagre som ny versjon» (Save as
 *      new version, D-098), the dialog says how to see the stored version first.
 * Spec: PROD-013, UD-006
 * Invariants:
 *   - Texts come from the page's config block (`saveOutdated`, saveOutdatedMessages.ts).
 *   - The choice that keeps both versions comes first; Canvas never offers it. «Avbryt» (Cancel) is last.
 * Collaborators: ./editorDialog.js (the dialog), ./editorSaveAnswers.js (asks, and carries the choice out),
 *   ../editorPage.ts (loads them), ../../../learningDesign/safeEditing/saveOutdatedMessages.ts (the texts).
 * Tests: apps/server/test/h5p/render/editorOutdatedScript.test.ts,
 *   apps/server/test/learningDesign/safeEditing/outdatedRoundTrip.browser.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/outdatedCanvas.browser.int.test.ts,
 *   apps/server/a11y/axeSaveOutdated.a11y.test.ts
 */
'use strict';
/* exported hvliOutdatedView */

/**
 * What the dialog about a newer stored version shows.
 * @param texts - The dialog's texts from the page's config (`saveOutdated`).
 * @param inCanvas - True in Canvas (`/lti/edit`): no copy, the way to see the stored version instead.
 * @returns The view for `hvliAskInDialog` (./editorDialog.js), with the choices `copy` (portal), `anyway` and `cancel`.
 */
function hvliOutdatedView(texts, inCanvas) {
  var copy = inCanvas ? [] : [{ value: 'copy', label: texts.saveAsCopy }];
  return {
    id: 'hvl-save-outdated',
    title: texts.title,
    body: texts.body,
    note: inCanvas ? texts.canvasPointer : texts.saveAsCopyHint,
    noteFor: inCanvas ? undefined : 'copy',
    choices: copy.concat([
      { value: 'anyway', label: texts.saveAnyway },
      { value: 'cancel', label: texts.cancel },
    ]),
  };
}
