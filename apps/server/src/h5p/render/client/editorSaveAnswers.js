/**
 * editorSaveAnswers — asks the author what a refused save asks, and sends the save again with everything the author has
 * answered so far.
 *
 * Why: one save can meet two questions in turn: the form is older than the stored activity (D-248), and the edit would
 *      reset learners' progress (D-093). Each answer stays with the save that is sent again, so one press on «Lagre»
 *      (Save) never asks twice about the same thing, while a new cause, such as a third save in between, asks anew.
 * Spec: PROD-013, UD-006, UD-013
 * Invariants:
 *   - The save is sent again with exactly the refused content. «Lagre likevel» (Save anyway) adds the fingerprint of the
 *     refusal it answers, so it replaces only the version the author was asked about; «Nullstill framgangen og lagre»
 *     (Reset progress and save) adds `confirmLearnerStateReset: true`.
 *   - «Avbryt» (Cancel) at any question sends nothing and keeps no answer, and neither does a save that is refused or
 *     fails after the answers: the next «Lagre» asks again.
 *   - The outcome says what the author agreed to. When another save with the same questions lands between the reset the
 *     author confirmed and their own save, the server keeps the progress although the outcome says it was reset.
 *   - While a request runs, «Lagre» holds focus (`page.holdSave`) and then the status region says so (`page.announce`),
 *     once the dialog is gone; the region is emptied before the next question. Each way ends with `page.settle`.
 *   - A save that is refused or fails is settled with the refusal, so the page lists its errors, shows the link to sign in
 *     when nobody is signed in, and keeps the reason on the page until the next save.
 *   - SECURITY: Canvas never sends a copy request (D-098); the copy route refuses an ltik as well.
 *   - After a copy the framing page is asked to open its editor (`hvli:content-copied`).
 * Collaborators: ./editorPage.js (calls it on a refused save), ./editorDialog.js, ./editorSaveChoice.js and
 *   ./editorOutdated.js (the questions), ./editorSaveRequests.js (the requests), ../editorPage.ts (loads them).
 * Tests: apps/server/test/h5p/render/editorSaveAnswersScript.test.ts,
 *   apps/server/test/h5p/render/editorSaveChoiceScript.test.ts,
 *   apps/server/test/learningDesign/safeEditing/outdatedRoundTrip.browser.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/saveChoiceRoundTrip.browser.int.test.ts
 */
'use strict';
/* exported hvliAsksAuthor, hvliAnswerRefusal */
/* global hvliAskInDialog, hvliTellFramer -- from ./editorDialog.js, loaded before this file */
/* global hvliSaveChoiceView, hvliOutdatedView -- from ./editorSaveChoice.js and ./editorOutdated.js, loaded before */
/* global hvliSaveContent, hvliSaveAsCopy -- from ./editorSaveRequests.js, loaded before this file */

/** Whether a refused save asks the author something, instead of only saying why it was refused. */
function hvliAsksAuthor(error) {
  return Boolean(error.outdated || error.resetNeeded);
}

/** What a stored save says: what it replaced, what it reset, or both. */
function hvliSavedText(answers, config) {
  var texts = [];
  if (answers.savedAnyway) texts.push(config.saveOutdated.savedAnyway);
  if (answers.confirmLearnerStateReset) texts.push(config.saveChoice.resetAndSaved);
  return texts.join(' ');
}

/** Saves the edit as a new version (portal only) and asks the framing page to open it. */
function hvliCopyInstead(content, page, texts) {
  page.holdSave();
  page.announce(texts.copying);
  return hvliSaveAsCopy(content, page.contentId, page.config).then(function (result) {
    // WHY: the work is stored in the new version, so opening it must not ask about unsaved work (D-248).
    page.copied();
    page.settle(texts.savedAsCopy);
    hvliTellFramer({ type: 'hvli:content-copied', contentId: result.contentId });
  });
}

/** Sends the save again with the answers so far; a new refusal is answered in its turn. */
function hvliSaveAgain(content, page, answers) {
  var config = page.config;
  page.holdSave();
  // A11Y: WCAG 4.1.3: a save can take a while; the polite status region says what runs meanwhile.
  page.announce(answers.confirmLearnerStateReset ? config.saveChoice.resetting : config.saveOutdated.saving);
  return hvliSaveContent(content, page.contentId, config, answers).then(
    function (result) {
      page.saved(result);
      page.settle(hvliSavedText(answers, config));
    },
    (error) => hvliAnswerRefusal(error, content, page, answers),
  );
}

/**
 * Answers a refused save: asks the author what it asks and carries the choice out, or settles with the reason.
 * @param error - The refusal of `hvliSaveContent` (./editorSaveRequests.js).
 * @param content - The editor's content of the refused save (`editor.getContent`).
 * @param page - `{ config, contentId, saved, copied, settle, announce, holdSave }` of ./editorPage.js.
 * @param answers - What the refused save was sent with: `basedOn` and `confirmLearnerStateReset`.
 * @returns A promise that resolves once the page is settled.
 */
function hvliAnswerRefusal(error, content, page, answers) {
  var config = page.config;
  var inCanvas = config.inCanvas === true;
  var failed = (why) => page.settle(why.statusText || config.messages.failed, why);
  if (!hvliAsksAuthor(error)) return Promise.resolve(failed(error));
  var texts = error.outdated ? config.saveOutdated : config.saveChoice;
  var view = error.outdated ? hvliOutdatedView(texts, inCanvas) : hvliSaveChoiceView(texts, inCanvas);
  // WHY: "saving" is not true while the author chooses; the outcome replaces the empty text afterwards.
  page.announce('');
  return hvliAskInDialog(view)
    .then(function (choice) {
      if (choice === 'copy' && !inCanvas) return hvliCopyInstead(content, page, texts);
      if (choice === 'reset')
        return hvliSaveAgain(content, page, Object.assign({}, answers, { confirmLearnerStateReset: true }));
      if (choice === 'anyway')
        return hvliSaveAgain(
          content,
          page,
          Object.assign({}, answers, { basedOn: error.stored, savedAnyway: true }),
        );
      // WHY: nothing is stored now either, so the page keeps this text as it keeps a refusal's.
      return page.settle(texts.cancelled, {});
    })
    .catch(failed);
}
