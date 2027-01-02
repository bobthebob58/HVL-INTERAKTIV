/**
 * editorPage — boots H5P's editor on our editor page, loads and saves the activity, lets the author answer what a
 * refused save asks, and focuses a finding's field.
 *
 * Why: the page has no inline script (D-070); a refused load or save says why in the server's words (UD-013) and, for a
 *      published activity, lists the errors to fix with "Gå til feltet" (Go to the field; D-074), since the
 *      Check tab sees only the stored version; a save that would reset others' progress or replace a newer
 *      stored version asks the author first (./editorSaveAnswers.js, PROD-013); and
 *      "Gå til feltet" (PROD-003) posts `hvli:go-to-field` with a path for this page. «Lagre» (Save) waits
 *      for H5P's editor (./editorStart.js): a click before it can save would otherwise leave the button
 *      disabled for good.
 * Spec: H5P-002, H5P-006, H5P-007, UD-006, UD-013, PROD-003, PROD-013
 * Invariants: settings come only from `#hvl-editor-config`, read only when it is the inert JSON script in the page's
 *   head (D-140); `hvli:content-saved` and `hvli:content-copied` go to, and
 *   `hvli:go-to-field` is taken from, the parent on our own origin only; server text is written as text, never as
 *   markup; «Lagre» is disabled while H5P's editor cannot save, and meanwhile the status says the activity is
 *   opening (not while a new activity waits for its content type); a question replaces the failure text of its
 *   409; each save of a stored activity carries the fingerprint of the version the form builds on, or an empty
 *   text when the server gave none, so that the save asks (D-248); while a chosen save or copy runs «Lagre» holds
 *   focus with `aria-disabled` (a click is ignored), and is enabled and focused before the outcome is announced;
 *   «Avbryt» (Cancel) saves nothing; Canvas never sends a copy request (D-098).
 * Collaborators: ../editorPage.ts, ./editorStart.js (H5P's editor and when it can save), ./editorFields.js and
 *   ./editorFieldReveal.js (a finding's path), ./editorSaveRequests.js (the requests), ./editorDialog.js
 *   (elements), ./editorSaveAnswers.js (the questions), ./editorLostFiles.js (files that are gone),
 *   ./editorUnsaved.js (the browser's question before the page is left), all loaded first;
 *   ../../../http/routes/contentRoutes.ts, apps/web/src/messaging/frameMessages.ts.
 * Tests: apps/server/test/h5p/editorPage.browser.int.test.ts, apps/server/test/h5p/render/editorPageScript.test.ts,
 *   apps/server/test/h5p/editorReadiness.browser.int.test.ts,
 *   apps/server/test/h5p/editorGoToField.browser.int.test.ts, apps/server/test/h5p/editorBlockedSave.browser.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/saveChoiceRoundTrip.browser.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/saveChoiceCanvas.browser.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/saveAsCopyLostFile.browser.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/saveChoiceLostFiles.browser.int.test.ts,
 *   apps/server/test/h5p/editorLostFiles.browser.int.test.ts
 */
'use strict';
/* global hvliGoToField -- from ./editorFields.js, loaded before this file */
/* global hvliLoadContent, hvliSaveContent -- from ./editorSaveRequests.js, loaded before this file */
/* global hvliChoiceElement -- from ./editorDialog.js, loaded before this file */
/* global hvliAnswerRefusal, hvliAsksAuthor -- from ./editorSaveAnswers.js, loaded before this file */
/* global hvliReportSaved, hvliUnsayStored -- from ./editorLostFiles.js, loaded before this file */
/* global hvliConfigureEditor, hvliStartEditor -- from ./editorStart.js, loaded before this file */
/* global hvliFollowUnsaved -- from ./editorUnsaved.js, loaded before this file */

(function startEditor() {
  var block = document.getElementById('hvl-editor-config');
  // SECURITY: only the inert JSON element the page wrote in its head is the page's own block (D-140).
  var own =
    block &&
    block.tagName === 'SCRIPT' &&
    block.type === 'application/json' &&
    block.parentNode === document.head;
  if (!own || !window.H5PEditor || !window.H5PIntegration) return;
  var config = JSON.parse(block.textContent || '{}');
  var ns = window.H5PEditor;
  var saveButton = document.getElementById('hvl-editor-save');
  var status = document.getElementById('hvl-editor-status');
  var findingList = document.getElementById('hvl-editor-findings');
  var lostBox = document.getElementById('hvl-editor-lost');
  var lostText = '';
  var contentId = config.contentId;
  /** The fingerprint of the stored version the form builds on. */
  var basedOn;
  var editor;
  var unsaved = hvliFollowUnsaved(() => editor);
  var held = false;
  var ready = false;
  hvliConfigureEditor(ns, window.H5PIntegration.editor, contentId);

  function announce(text) {
    status.textContent = text;
  }
  // A11Y: WCAG 4.1.2, 4.1.3: «Lagre» is enabled only while H5P's editor can save (./editorStart.js), so no click is
  // silently lost; while a content type opens the status says so, and that text goes once it has opened.
  function setReady(canSave) {
    ready = canSave;
    saveButton.disabled = !canSave;
    if (!canSave) announce(config.messages.loading);
    else if (status.textContent === config.messages.loading) announce('');
    if (canSave) unsaved.watch();
  }
  function start(library, params) {
    var container = document.querySelector('.h5p-editor');
    var frameTitle = config.messages.editorFrameTitle;
    editor = hvliStartEditor(ns, { library, params, container, frameTitle, onReadiness: setReady });
  }

  // PROD-003: each error is named by an icon and a word, never by colour alone (UD-003), and describes its button.
  function showErrors(errors) {
    findingList.replaceChildren();
    findingList.parentElement.hidden = errors.length === 0;
    errors.forEach(function (finding, index) {
      var label = hvliChoiceElement('strong', config.messages.errorLabel + ':');
      label.prepend(hvliChoiceElement('span', '✗ ', { 'aria-hidden': 'true' }));
      var text = hvliChoiceElement('p', ' ' + finding.message, { id: 'hvl-editor-finding-' + index });
      text.prepend(label);
      var item = findingList.appendChild(hvliChoiceElement('li', ''));
      item.append(text);
      if (typeof finding.path !== 'string' || finding.path === '') return;
      var button = hvliChoiceElement('button', config.messages.goToField, {
        type: 'button',
        'aria-describedby': text.id,
      });
      button.addEventListener('click', () => goToField(finding.path));
      item.append(button);
    });
  }

  function saved(result) {
    unsaved.stored();
    contentId = result.contentId;
    basedOn = result.stored || '';
    var page = { box: lostBox, texts: config.lostFiles, isNew: !config.contentId, goToField, saveButton };
    lostText = hvliReportSaved(result, page);
  }
  // A11Y: WCAG 2.4.3: «Lagre» holds focus while a chosen request runs, unavailable by `aria-disabled` (D-093).
  function holdSave() {
    held = true;
    saveButton.disabled = false;
    saveButton.setAttribute('aria-disabled', 'true');
    saveButton.focus();
  }
  // A11Y: WCAG 2.4.3, 4.1.3: after the save choice, «Lagre» is enabled and focused first, then the outcome is
  // announced in the status region, which the open dialog kept inert (D-093).
  function settle(text, errors) {
    held = false;
    saveButton.removeAttribute('aria-disabled');
    saveButton.disabled = false;
    saveButton.focus();
    announce(text + lostText);
    showErrors(errors || []);
  }
  function save() {
    if (held || !ready) return;
    saveButton.disabled = true;
    showErrors([]);
    lostText = '';
    hvliUnsayStored(lostBox);
    announce(config.messages.saving);
    var done = () => void (saveButton.disabled = !ready);
    unsaved.sent();
    editor.getContent(
      function (content) {
        hvliSaveContent(content, contentId, config, { basedOn: basedOn })
          .then(function (result) {
            // A11Y: WCAG 2.4.3: «Lagre» is enabled first, so that it can take the focus from the emptied notice.
            done();
            saved(result);
            announce(config.messages.saved + lostText);
          })
          .catch(function (error) {
            // PROD-013: the author answers this 409 in a dialog, which stands in for the failure text.
            if (hvliAsksAuthor(error)) {
              var page = { config, contentId, saved, settle, announce, holdSave, copied: unsaved.stored };
              return hvliAnswerRefusal(error, content, page, { basedOn: basedOn });
            }
            announce(error.statusText || config.messages.failed);
            showErrors(error.openErrors || []);
            done();
          });
      },
      function () {
        announce(config.messages.failed);
        done();
      },
    );
  }

  // A11Y: WCAG 2.4.3, 4.1.3: focuses the field (./editorFields.js waits while H5P builds it), or the closest part and
  // says so; an earlier "not reached" is emptied first (a refused save's reason stays), so a new one is announced.
  function goToField(path) {
    var editorFrame = document.querySelector('iframe.h5p-editor-iframe');
    var notReached = [config.messages.fieldNotReached, config.messages.titleNotReached];
    if (notReached.includes(status.textContent)) announce('');
    hvliGoToField(() => editor && editor.selector && editor.selector.form, path, {
      fallback: () => editorFrame || saveButton,
      notReached: () => announce(config.messages.fieldNotReached),
      titleNotReached: () => announce(config.messages.titleNotReached),
    });
  }

  window.addEventListener('message', function (event) {
    var data = event.data || {};
    // SECURITY: only the web app page that frames us, on our own origin, may move focus in the editor.
    if (event.origin !== location.origin || event.source !== window.parent) return;
    if (data.type === 'hvli:go-to-field' && typeof data.path === 'string' && data.path.length <= 1000)
      goToField(data.path);
  });
  saveButton.addEventListener('click', save);
  if (!contentId) return start(undefined, undefined);
  announce(config.messages.loading);
  hvliLoadContent(contentId, config)
    .then(function (result) {
      basedOn = result.stored || '';
      start(result.library, JSON.stringify(result.params));
    })
    .catch(function (error) {
      announce(error.statusText || config.messages.failed);
    });
})();
