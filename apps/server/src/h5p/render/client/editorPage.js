/**
 * editorPage — boots H5P's editor on our editor page, loads and saves the activity, lets the author answer what a
 * refused save asks, and focuses a finding's field.
 *
 * Why: the page has no inline script (D-070); a refused load or save says why in the server's words (UD-013) and, for a
 *      published activity, lists the errors to fix with "Gå til feltet" (Go to the field; D-074), since the Check tab
 *      sees only the stored version; a save that would reset others' progress or replace a newer stored version asks
 *      the author first (./editorSaveAnswers.js, PROD-013); and "Gå til feltet" (PROD-003) posts `hvli:go-to-field`
 *      with a path for this page. «Lagre» (Save) waits for H5P's editor (./editorStart.js): a click before it can save
 *      would otherwise leave the button disabled for good.
 * Spec: H5P-002, H5P-006, H5P-007, UD-006, UD-013, PROD-003, PROD-013, AUTH-003
 * Invariants: settings come only from `#hvl-editor-config`, read only when it is the inert JSON script in the page's
 *   head (D-140); `hvli:content-saved` and `hvli:content-copied` go to, and `hvli:go-to-field` is taken from, the
 *   parent on our own origin only; server text is written as text, never as markup; «Lagre» is disabled while H5P's
 *   editor cannot save, and meanwhile the status says the activity is opening (not while a new activity waits for its
 *   content type); a question replaces the failure text of its 409; a save, or a content type, refused because nobody
 *   is signed in says so, with the link to sign in (./editorStatus.js says how long each text stands); after a new
 *   login of the same person the form goes on saving (./editorSession.js, D-249); each save of a stored activity
 *   carries the fingerprint of the version the form builds on, or an empty text when the server gave none, so that
 *   the save asks (D-248); while a chosen save or copy runs «Lagre» holds focus with `aria-disabled` (a click is
 *   ignored), and is enabled and focused before the outcome is announced; «Avbryt» (Cancel) saves nothing; Canvas
 *   never sends a copy request (D-098).
 * Collaborators: ../editorPage.ts, ./editorStatus.js (the status line), ./editorStart.js (H5P's editor and when it
 *   can save), ./editorFields.js and ./editorFieldReveal.js (a finding's path), ./editorSaveRequests.js (the
 *   requests), ./editorErrorList.js (the errors), ./editorSession.js (a new login), ./editorTypeRequests.js (H5P's
 *   requests for content types), ./editorSaveAnswers.js (the questions), ./editorLostFiles.js (files that are gone),
 *   ./editorUnsaved.js (the browser's question before the page is left), all loaded first;
 *   ../../../http/routes/contentRoutes.ts, apps/web/src/messaging/frameMessages.ts.
 * Tests: apps/server/test/h5p/editorPage.browser.int.test.ts, apps/server/test/h5p/render/editorPageScript.test.ts,
 *   apps/server/test/h5p/editorReadiness.browser.int.test.ts, apps/server/test/h5p/editorGoToField.browser.int.test.ts,
 *   apps/server/test/h5p/editorBlockedSave.browser.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/saveChoiceRoundTrip.browser.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/saveChoiceCanvas.browser.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/saveAsCopyLostFile.browser.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/saveChoiceLostFiles.browser.int.test.ts,
 *   apps/server/test/h5p/editorLostFiles.browser.int.test.ts, apps/server/test/h5p/editorNewLogin.browser.int.test.ts,
 *   apps/server/test/h5p/editorNewLoginSaves.browser.int.test.ts,
 *   apps/server/test/h5p/editorNewLoginUpgrade.browser.int.test.ts,
 *   apps/server/test/h5p/editorNewestChoice.browser.int.test.ts, apps/server/test/h5p/editorAccessEnded.browser.int.test.ts
 */
'use strict';
/* global hvliGoToField -- from ./editorFields.js, loaded before this file */
/* global hvliLoadContent, hvliSaveContent -- from ./editorSaveRequests.js, loaded before this file */
/* global hvliAnswerRefusal, hvliAsksAuthor -- from ./editorSaveAnswers.js, loaded before this file */
/* global hvliReportSaved, hvliUnsayStored -- from ./editorLostFiles.js, loaded before this file */
/* global hvliShowErrors -- from ./editorErrorList.js, loaded before this file */
/* global hvliConfigureEditor, hvliStartEditor -- from ./editorStart.js, loaded before this file */
/* global hvliFollowSession, hvliFollowTypes -- from ./editorSession.js and ./editorTypeRequests.js, loaded before */
/* global hvliFollowUnsaved, hvliStatusLine -- from ./editorUnsaved.js and ./editorStatus.js, loaded before */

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
  var findingList = document.getElementById('hvl-editor-findings');
  /** The link to sign in is in the portal only. */
  var [line, signIn] = ['hvl-editor-status', 'hvl-editor-sign-in'].map((id) => document.getElementById(id));
  var status = hvliStatusLine(line, signIn, config.messages);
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
  var types = hvliFollowTypes(() => editor, config, typeRefused);
  hvliFollowSession(config, window.H5PIntegration, types.sendAgain);

  /** Says why a content type is missing; without a refusal it is being fetched again. */
  function typeRefused(refusal) {
    if (refusal) status.typeRefused(refusal);
    else status.typeAskedFor(ready);
  }
  // A11Y: WCAG 4.1.2, 4.1.3: «Lagre» is enabled only while H5P's editor can save (./editorStart.js), so no click is
  // silently lost; while a content type opens the status says so, and that text goes once it has opened.
  function setReady(canSave) {
    ready = canSave;
    saveButton.disabled = !canSave;
    if (!canSave) return status.opening();
    status.opened();
    unsaved.watch();
  }
  function start(library, params) {
    var container = document.querySelector('.h5p-editor');
    var frameTitle = config.messages.editorFrameTitle;
    var heard = { onReadiness: setReady, onFrame: types.watch };
    editor = hvliStartEditor(ns, { library, params, container, frameTitle, ...heard });
  }

  var showErrors = (errors) => hvliShowErrors(findingList, errors, config.messages, goToField);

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
  function settle(text, refusal) {
    held = false;
    saveButton.removeAttribute('aria-disabled');
    saveButton.disabled = false;
    saveButton.focus();
    if (refusal) status.notSaved(text + lostText, refusal.signedOut);
    else status.say(text + lostText);
    showErrors((refusal && refusal.openErrors) || []);
  }
  /** Says why the work is not saved; «Lagre» can be pressed again. */
  function notSaved(error) {
    status.notSaved(error.statusText || config.messages.failed, error.signedOut);
    showErrors(error.openErrors || []);
    saveButton.disabled = !ready;
  }
  function save() {
    if (held || !ready) return;
    saveButton.disabled = true;
    showErrors([]);
    lostText = '';
    hvliUnsayStored(lostBox);
    status.saving();
    unsaved.sent();
    types.getContent(function (content) {
      hvliSaveContent(content, contentId, config, { basedOn: basedOn })
        .then(function (result) {
          // A11Y: WCAG 2.4.3: «Lagre» is enabled first, so that it can take the focus from the emptied notice.
          saveButton.disabled = !ready;
          saved(result);
          status.say(config.messages.saved + lostText);
        })
        .catch(function (error) {
          // PROD-013: the author answers this 409 in a dialog, which stands in for the failure text.
          if (!hvliAsksAuthor(error)) return notSaved(error);
          var page = { config, contentId, saved, settle, announce: status.say, holdSave };
          page.copied = unsaved.stored;
          return hvliAnswerRefusal(error, content, page, { basedOn: basedOn });
        });
    }, notSaved);
  }

  // A11Y: WCAG 2.4.3, 4.1.3: focuses the field (./editorFields.js waits while H5P builds it), or the closest part and
  // says so; an earlier "not reached" is emptied first (a refused save's reason stays), so a new one is announced.
  function goToField(path) {
    var editorFrame = document.querySelector('iframe.h5p-editor-iframe');
    var notReached = [config.messages.fieldNotReached, config.messages.titleNotReached];
    if (status.shows(notReached)) status.say('');
    hvliGoToField(() => editor && editor.selector && editor.selector.form, path, {
      fallback: () => editorFrame || saveButton,
      notReached: () => status.say(config.messages.fieldNotReached),
      titleNotReached: () => status.say(config.messages.titleNotReached),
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
  status.opening();
  hvliLoadContent(contentId, config)
    .then(function (result) {
      basedOn = result.stored || '';
      start(result.library, JSON.stringify(result.params));
    })
    .catch(function (error) {
      status.say(error.statusText || config.messages.failed);
    });
})();
