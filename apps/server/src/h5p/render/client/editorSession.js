/**
 * editorSession — keeps the open form able to save after the person has signed in again in another tab, and says what a
 * save means that is refused because nobody, or somebody else, is signed in.
 *
 * Why: the portal's login ends two hours after the last request, and writing in the form sends none. After a new login the
 *      page still holds the ended session's token, so every save, upload and new piece would be refused until the page is
 *      loaded again, which throws the work away. The page therefore asks the server whose session it is now and takes the
 *      new token, but only for the person it was opened by (AUTH-003, D-249; the web app's own pages do the same,
 *      apps/web/src/api/csrfRetry.ts).
 * Spec: AUTH-003, H5P-007, UD-013
 * Invariants:
 *   - SECURITY: a token is taken only from an answer that says `samePerson: true` to the proof the server wrote into this
 *     page. Somebody else's session, no answer, an unclear one and a page without a proof change nothing.
 *   - It asks when its tab is shown, because an upload that is refused gives H5P no second try; when a request of the page
 *     is refused for its token (./editorSaveRequests.js, which sends it again at most once); when one of H5P's for a
 *     content type is refused with any 401; and when a save waits for a content type that was refused before (both
 *     ./editorTypeRequests.js).
 *   - Canvas's page carries no proof and never asks: its access is the ltik's day, which nothing in the page can renew.
 *   - A tab that is shown says nothing; only a refused save, copy or content type does, and its text never advises to load
 *     the page again.
 *   - PRIVACY: the proof goes only into a header of `GET /auth/session`. The token goes where the page's first one is: the
 *     page's settings, and H5P's addresses for its own requests.
 *   - An answer that arrives after a later question's was taken changes nothing.
 * Collaborators: ./editorPage.js (starts it), ./editorSaveRequests.js, ./editorTypeRequests.js,
 *   ../editorPage.ts (the proof and the texts),
 *   ../../../auth/session/samePersonProof.ts, ../../../auth/feide/feideLoginRoutes.ts (`/auth/session`),
 *   ../../HvlUrlGenerator.ts (which of H5P's addresses carry the token).
 * Tests: apps/server/test/h5p/render/editorSessionScript.test.ts, apps/server/test/h5p/editorNewLogin.browser.int.test.ts,
 *   apps/server/test/h5p/editorNewLoginSaves.browser.int.test.ts,
 *   apps/server/test/h5p/editorNewLoginUpgrade.browser.int.test.ts, apps/server/test/h5p/editorAccessEnded.browser.int.test.ts,
 *   apps/server/e2e/editorNewLogin.e2e.test.ts, apps/server/a11y/axeSignedOutSave.a11y.test.ts
 */
'use strict';
/* exported hvliFollowSession, hvliSignInRefusal */

/**
 * Puts a new token in place of the old one in H5P's addresses.
 * @param integration - `window.H5PIntegration`. The editor's frame shares its `editor` and `ajax` objects, so they are
 *   changed in place.
 */
function hvliRenewAddresses(integration, old, token) {
  var pair = (value) => 'csrf=' + encodeURIComponent(value);
  var places = [
    [integration, 'ajaxPath'],
    [integration.editor, 'ajaxPath'],
    [integration.ajax, 'contentUserData'],
    [integration.ajax, 'setFinished'],
  ];
  places.forEach(function (place) {
    var [holder, name] = place;
    if (holder && typeof holder[name] === 'string')
      holder[name] = holder[name].replace(pair(old), () => pair(token));
  });
}

/**
 * Follows the person's session for one editor page: asks when the tab is shown, and gives the page's requests
 * `config.askSession`, which answers `same`, `someone-else`, `signed-out` or `unknown`.
 * @param config - The page's settings; `config.token` is replaced when the same person has a newer one.
 * @param integration - `window.H5PIntegration`.
 * @param onRenewed - Called after a new token is in place.
 */
function hvliFollowSession(config, integration, onRenewed) {
  // SECURITY: a page that cannot show whose it is asks nothing and takes nothing.
  if (config.inCanvas || !config.personProof) return;
  var asked = 0;
  var taken = 0;
  function read(answer, turn) {
    if (answer.samePerson === false) return 'someone-else';
    var token = answer.csrfToken;
    if (answer.samePerson !== true || typeof token !== 'string' || token === '') return 'unknown';
    var old = config.token.value;
    if (turn > taken && token !== old) {
      taken = turn;
      config.token = { name: 'csrf', value: token };
      hvliRenewAddresses(integration, old, token);
      onRenewed();
    }
    return 'same';
  }
  config.askSession = function () {
    var turn = ++asked;
    return fetch('/auth/session', {
      headers: { Accept: 'application/json', 'x-hvli-person-proof': config.personProof },
      credentials: 'same-origin',
      cache: 'no-store',
    })
      .then(function (response) {
        if (response.status === 401) return 'signed-out';
        return response.ok ? response.json().then((answer) => read(answer, turn)) : 'unknown';
      })
      .catch(() => 'unknown');
  };
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') void config.askSession();
  });
}

/**
 * What a save, a copy or a content type says when it is refused (401) because access is over.
 * @param error - The refusal of ./editorSaveRequests.js; `error.session` is what the page heard about its session.
 * @returns The `statusText`, and `signedOut: true` when the link to sign in belongs to it; nothing for another refusal.
 */
function hvliSignInRefusal(error, config) {
  var texts = config.messages.notSaved;
  if (error.status !== 401 || !texts) return {};
  if (config.inCanvas) return error.errorCode === 'hvl:ltik-invalid' ? { statusText: texts.accessEnded } : {};
  if (error.errorCode !== 'hvl:csrf-invalid' || error.session === 'signed-out')
    return { statusText: texts.signedOut, signedOut: true };
  // WHY: the server's own text for this refusal says to load the page again, which would throw the work away.
  return { statusText: error.session === 'someone-else' ? texts.someoneElse : config.messages.failed };
}
