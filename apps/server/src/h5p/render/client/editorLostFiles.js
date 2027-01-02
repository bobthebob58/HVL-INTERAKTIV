/**
 * editorLostFiles — tells the author, after a stored save, which pieces of the activity are without their file because
 * the file no longer exists, with «Gå til feltet» (Go to the field) for each.
 *
 * Why: the save is stored, so this is no error; but only the author can choose the file again, and a learner would meet
 *      an empty place. After the first save of a new activity the web app opens the activity's own page at once, and
 *      the list would be gone before it is read. So that page is not told until the author presses «Gå vidare til
 *      aktiviteten» (Continue to the activity) at the end of the list, or a later save has every file.
 * Spec: H5P-006, UD-003, UD-006, UD-013
 * Invariants:
 *   - Texts come from the page's config (`lostFiles`) and the server's answer, and are written as text, never as
 *     markup.
 *   - Each line has an icon and a word, never colour alone; each button is described by its line.
 *   - A11Y: focus is never taken into the list. The status region (./editorPage.js) says how many files are gone and
 *     where the list is; the list itself is no live region. When the focus stands on a button of the list as it is built
 *     afresh, it moves to the button in the same place or the last one of the list, from the button that goes on to the
 *     new one, and to «Lagre» when every file is there. It never moves from a line to the button that leaves the form.
 *   - The list, with the button that goes on, stays until a save is answered as stored, and is then emptied or built
 *     afresh. A save that fails, is refused or asks the author something leaves it: the files are still gone, and the page
 *     around may still wait. Only the text that everything else is saved goes when «Lagre» (Save) is pressed.
 *   - The button that goes on leaves the form, so the text at it says that changes made since the save must be saved
 *     first. With such changes the browser asks as well (./editorUnsaved.js).
 *   - «Gå til feltet» reaches the field, or on a slide and in a branching scenario perhaps only the nearest part of the
 *     form; the status region then says so (./editorFields.js). The line therefore names the piece by itself.
 *   - A refused «Lagre som ny versjon» (Save as a new version) is an error and is not shown here (./editorPage.js).
 * Collaborators: ./editorPage.js (calls it; loaded after this file), ./editorDialog.js (elements, the message to the
 *   page around), ../../lostFileMessages.ts (the lines), ../editorPage.ts (the box and the texts).
 * Tests: apps/server/test/h5p/render/editorLostFilesScript.test.ts,
 *   apps/server/test/h5p/editorLostFiles.browser.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/saveChoiceLostFiles.browser.int.test.ts,
 *   apps/server/test/h5p/pasteOfEndedUpload.browser.int.test.ts, apps/server/a11y/axeEditorLostFiles.a11y.test.ts
 */
'use strict';
/* exported hvliReportSaved, hvliUnsayStored */
/* global hvliChoiceElement, hvliTellFramer -- from ./editorDialog.js, loaded before this file */

/** One line of the list, with its «Gå til feltet». */
function hvliLostFileLine(lost, index, texts, goToField) {
  var item = hvliChoiceElement('li', '');
  var line = item.appendChild(hvliChoiceElement('p', ' ' + lost.message, { id: 'hvl-editor-lost-' + index }));
  var label = hvliChoiceElement('strong', texts.label + ':');
  label.prepend(hvliChoiceElement('span', '⚠ ', { 'aria-hidden': 'true' }));
  line.prepend(label);
  var button = hvliChoiceElement('button', texts.goToField, { type: 'button', 'aria-describedby': line.id });
  button.addEventListener('click', () => goToField(lost.path));
  item.append(button);
  return item;
}

/**
 * Takes the text that everything else is saved out of the notice, because the save that starts is not stored yet. The
 * heading, the list and the button that goes on stay.
 * @param box - The page's box for the notice; it may be empty.
 */
function hvliUnsayStored(box) {
  var text = box.querySelector('h2 + p');
  if (text) text.remove();
}

/**
 * Tells the page around that the activity is saved (`hvli:content-saved`), and shows which files are gone, in place of
 * what the save before showed.
 * @param result - The server's answer: `contentId`, and `lostFiles` when files are gone.
 * @param page - `{ box, texts, isNew, goToField, saveButton }`: the page's box for the list, the texts
 *   (`config.lostFiles`), whether the page was opened for a new activity, what «Gå til feltet» does with a path, and
 *   «Lagre», which can take the focus.
 * @returns What the status region adds to the outcome of the save: a text, empty when every file is there.
 */
function hvliReportSaved(result, page) {
  var lost = Array.isArray(result.lostFiles) ? result.lostFiles : [];
  var goOn = () => hvliTellFramer({ type: 'hvli:content-saved', contentId: result.contentId });
  var waits = lost.length > 0 && page.isNew && window.parent !== window;
  if (!waits) goOn();
  var inBox = page.box.contains(document.activeElement);
  var focusedLine = Array.from(page.box.querySelectorAll('ul button')).indexOf(document.activeElement);
  page.box.replaceChildren();
  page.box.hidden = lost.length === 0;
  if (lost.length === 0) {
    if (inBox) page.saveButton.focus();
    return '';
  }
  var texts = page.texts;
  page.box.append(hvliChoiceElement('h2', texts.heading), hvliChoiceElement('p', texts.body));
  var list = page.box.appendChild(hvliChoiceElement('ul', ''));
  lost.forEach((one, index) => list.append(hvliLostFileLine(one, index, texts, page.goToField)));
  var wayOn;
  if (waits) {
    var note = page.box.appendChild(
      hvliChoiceElement('p', texts.goOnFirst, { id: 'hvl-editor-go-on-first' }),
    );
    wayOn = hvliChoiceElement('button', texts.goOn, { type: 'button', 'aria-describedby': note.id });
    wayOn.addEventListener('click', goOn);
    page.box.appendChild(hvliChoiceElement('p', '')).append(wayOn);
  }
  var lines = list.querySelectorAll('button');
  if (focusedLine >= 0) lines[Math.min(focusedLine, lines.length - 1)].focus();
  else if (inBox) (wayOn || lines[lines.length - 1]).focus();
  return ' ' + texts.saved.replace('{{count}}', lost.length);
}
