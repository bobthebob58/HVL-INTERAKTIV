/**
 * editorSaveChoice — the question to an author whose structural edit would reset other people's saved progress
 * (PROD-013): cancel, reset the progress and save, or (in the portal) save the edit as a new version.
 *
 * Why: a structural edit resets the progress learners have saved, so the server refuses it with 409
 *      `hvl:learner-state-reset-needed` until the author has chosen (D-093). Canvas offers reset or cancel, with a
 *      pointer to the portal (D-098).
 * Spec: PROD-013, UD-006
 * Invariants:
 *   - Texts come from the page's config block (`saveChoice`, saveChoiceMessages.ts).
 *   - Canvas never offers a copy. «Avbryt» (Cancel) is last, as the web app's dialogs put the secondary action last.
 * Collaborators: ./editorDialog.js (the dialog), ./editorSaveAnswers.js (asks, and carries the choice out),
 *   ../editorPage.ts (loads them), ../../../learningDesign/safeEditing/saveChoiceMessages.ts (the texts).
 * Tests: apps/server/test/h5p/render/editorSaveChoiceScript.test.ts,
 *   apps/server/test/learningDesign/safeEditing/saveChoiceRoundTrip.browser.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/saveChoiceKeyboard.browser.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/saveChoiceCanvas.browser.int.test.ts,
 *   apps/server/a11y/axeSaveChoice.a11y.test.ts
 */
'use strict';
/* exported hvliSaveChoiceView */

/**
 * What the dialog about learners' progress shows.
 * @param texts - The dialog's texts from the page's config (`saveChoice`).
 * @param inCanvas - True in Canvas (`/lti/edit`): no copy, the pointer to the portal instead.
 * @returns The view for `hvliAskInDialog` (./editorDialog.js), with the choices `reset`, `copy` (portal) and `cancel`.
 */
function hvliSaveChoiceView(texts, inCanvas) {
  var choices = [{ value: 'reset', label: texts.reset }];
  if (!inCanvas) choices.push({ value: 'copy', label: texts.saveAsCopy });
  return {
    id: 'hvl-save-choice',
    title: texts.title,
    body: texts.body,
    note: inCanvas ? texts.canvasPointer : texts.saveAsCopyHint,
    noteFor: inCanvas ? undefined : 'copy',
    choices: choices.concat([{ value: 'cancel', label: texts.cancel }]),
  };
}
