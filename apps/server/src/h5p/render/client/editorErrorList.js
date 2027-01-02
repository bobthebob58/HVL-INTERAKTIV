/**
 * editorErrorList — the list of errors under «Lagre» (Save) after a refused save, each with «Gå til feltet» (Go to the
 * field).
 *
 * Why: a save of a published activity can be refused for errors the author must fix (D-074), and a new version for
 *      pieces whose file is gone; the author meets them on the page with the form, not only as a status text.
 * Spec: PROD-003, UD-003
 * Invariants:
 *   - Each error is named by an icon and a word, never by colour alone, and describes its button.
 *   - The server's text is written as text, never as markup. An error without a path has no button.
 *   - The box around the list is hidden while the list is empty.
 * Collaborators: ./editorPage.js (calls it), ./editorDialog.js (`hvliChoiceElement`), ../editorPage.ts (the box).
 * Tests: apps/server/test/h5p/editorBlockedSave.browser.int.test.ts,
 *   apps/server/test/h5p/editorGoToField.browser.int.test.ts
 */
'use strict';
/* exported hvliShowErrors */
/* global hvliChoiceElement -- from ./editorDialog.js, loaded before this file */

/**
 * Shows the errors in place of the earlier ones.
 * @param list - The list element.
 * @param errors - `{ message, path }` each; an empty array hides the box.
 * @param messages - The page's texts (`errorLabel`, `goToField`).
 * @param goToField - Called with the error's path when its button is pressed.
 */
function hvliShowErrors(list, errors, messages, goToField) {
  list.replaceChildren();
  list.parentElement.hidden = errors.length === 0;
  errors.forEach(function (finding, index) {
    var label = hvliChoiceElement('strong', messages.errorLabel + ':');
    label.prepend(hvliChoiceElement('span', '✗ ', { 'aria-hidden': 'true' }));
    var text = hvliChoiceElement('p', ' ' + finding.message, { id: 'hvl-editor-finding-' + index });
    text.prepend(label);
    var item = list.appendChild(hvliChoiceElement('li', ''));
    item.append(text);
    if (typeof finding.path !== 'string' || finding.path === '') return;
    var button = hvliChoiceElement('button', messages.goToField, {
      type: 'button',
      'aria-describedby': text.id,
    });
    button.addEventListener('click', () => goToField(finding.path));
    item.append(button);
  });
}
