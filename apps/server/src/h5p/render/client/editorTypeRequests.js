/**
 * editorTypeRequests — follows H5P's own requests for content types, so that one that is refused or fails neither holds a
 * save for good nor leaves a piece waiting for ever.
 *
 * Why: H5P fetches a content type when a piece or a new activity needs it, and also inside `getContent`, before a save,
 *      when a newer minor version of the activity's type is installed than the one it was stored with. H5P does nothing
 *      when such a request fails: «Lagre» (Save) would stay disabled at «Lagrar …» (Saving), and the type would stay
 *      marked as asked for, so that every later piece of it waits too. After the login has ended, that is the first request
 *      to be refused (AUTH-003, D-249).
 * Spec: AUTH-003, H5P-007, UD-006, UD-013
 * Invariants:
 *   - `getContent` calls exactly one of its two functions, once. What H5P hands over after the save has ended is not sent.
 *   - SECURITY: a refused request is sent again only when `config.askSession` has said that the session is still this
 *     page's person's, and only with a newer token than it was refused with, so the same token is never tried twice.
 *   - While nobody, or somebody else, is signed in, the request is kept, and H5P's mark with it. H5P's callbacks wait on
 *     that mark, so the answer to the request sent again opens the new activity's form, goes on with the save, and fills in
 *     the piece, each once. A piece in which the author has chosen again since is left as it is (./editorTypeChoices.js).
 *   - A save that needs the two scripts that change a form to a newer version has them before H5P is asked for the content,
 *     and fails when one does not come; the next save fetches it again. Any other save neither needs them nor waits for
 *     them.
 *   - Any other failure, and every one in Canvas, takes the mark away, so the type can be chosen or saved again.
 *   - Without a save that waits, only a person who is signed out, somebody else's session and the end of Canvas's day are
 *     told of, and told of no longer once the refused requests are sent again.
 * Collaborators: ./editorPage.js (saves through it, and shows what it tells), ./editorSession.js (`askSession`, the texts),
 *   ./editorStart.js (gives it H5P's frame), ./editorTypeChoices.js, ./editorUnsaved.js (reads the same marks), H5P's
 *   h5peditor.js, h5peditor-editor.js and h5peditor-library-list-cache.js (the pinned editor, D-022).
 * Tests: apps/server/test/h5p/render/editorTypeRequestsScript.test.ts,
 *   apps/server/test/h5p/render/editorUpgradeScripts.test.ts,
 *   apps/server/test/h5p/editorNewLoginUpgrade.browser.int.test.ts, apps/server/test/h5p/editorNewLogin.browser.int.test.ts,
 *   apps/server/test/h5p/editorAccessEnded.browser.int.test.ts
 */
'use strict';
/* exported hvliFollowTypes */
/* global hvliSignInRefusal -- from ./editorSession.js, loaded before this file */
/* global HVLI_TOKEN_REFUSED -- from ./editorSaveRequests.js, loaded before this file */
/* global hvliKeepNewestChoice -- from ./editorTypeChoices.js, loaded before this file */

/**
 * The content types one of H5P's requests asks for.
 * @param ns - The `H5PEditor` of H5P's frame.
 * @param request - jQuery's settings of the request.
 * @returns Their names, and the record in which H5P marks them as asked for; nothing for any other request.
 */
function hvliAskedTypes(ns, request) {
  // UPSTREAM: https://github.com/h5p/h5p-editor-php-library/blob/ab2daa18bd61b19e7f8729e22eec88f3b637a868/scripts/h5peditor.js
  // `loadLibrary` puts 0 for a type into `libraryCache`, and `LibraryListCache.getLibraries` puts true for each type of a
  // list into `librariesComingIn`, and neither takes its mark away when the request fails. This file can be removed when
  // a failed request ends with an error that `getContent` and the form's fields pass on.
  var query = new URLSearchParams(request.url.split('?')[1]);
  // WHY: the page's first list says itself that it failed, and has no `success` that a second answer would reach.
  if (query.get('action') !== 'libraries' || !request.success) return undefined;
  if (!query.has('machineName'))
    return {
      marks: ns.LibraryListCache.librariesComingIn,
      names: new URLSearchParams(request.data).getAll('libraries[]'),
    };
  var version = query.get('majorVersion') + '.' + query.get('minorVersion');
  return { marks: ns.libraryCache, names: [query.get('machineName') + ' ' + version] };
}

/**
 * Whether H5P changes the form to a newer version of its content type before a save.
 * @param ns - The `H5PEditor` of H5P's frame.
 * @param editor - The `H5PEditor.Editor`.
 * @returns True when a newer version is installed than the form's.
 */
function hvliNeedsUpgrade(ns, editor) {
  // WHY: the same question to the same function as in H5P's own `getContent` (h5peditor-editor.js).
  var list = editor.selector.libraries;
  var type = new ns.ContentType(editor.getLibrary());
  return Boolean(ns.ContentType.getPossibleUpgrade(type, list.libraries || list));
}

/**
 * Follows H5P's requests for content types on one editor page.
 * @param getEditor - Gives the `H5PEditor.Editor`.
 * @param config - The page's settings; `config.token` is the current token, `config.askSession` the portal's question.
 * @param onRefused - Told `{ statusText, signedOut }` when a type is refused while no save waits, and called with nothing
 *   when the refused types are asked for again.
 * @returns `watch(frame)` for H5P's frame, `getContent(onContent, onFailed)` in place of H5P's, and `sendAgain()` once a
 *   new token is in place.
 */
function hvliFollowTypes(getEditor, config, onRefused) {
  var ns;
  /** The `H5PIntegration` of H5P's frame. */
  var core;
  /** The refused requests, by what they ask for. */
  var refused = new Map();
  /** The save that waits for H5P's content. */
  var waiting;

  function tell(refusal) {
    var save = waiting;
    waiting = undefined;
    if (save) save.onFailed(refusal);
    else if (refusal.statusText && refusal.statusText !== config.messages.failed) onRefused(refusal);
  }
  /** The asked types that H5P still waits for; none of them once another content type has been chosen. */
  function marked(asked) {
    return asked.names.filter((name) => asked.marks[name] === 0 || asked.marks[name] === true);
  }
  function forget(asked) {
    marked(asked).forEach((name) => delete asked.marks[name]);
  }
  /**
   * Sends the refused requests with the page's token, and gives up those that were refused with that one.
   * @returns Whether one was given up.
   */
  function sendAgain() {
    var token = encodeURIComponent(config.token.value);
    var givenUp = false;
    var sent = false;
    refused.forEach(function (request, name) {
      refused.delete(name);
      var asked = hvliAskedTypes(ns, request);
      var url = request.url.replace(/([?&]csrf=)[^&]*/, (_pair, key) => key + token);
      if (url !== request.url) {
        if (marked(asked).length === 0) return;
        sent = true;
        return void ns.$.ajax(Object.assign({}, request, { url: url }));
      }
      forget(asked);
      givenUp = true;
    });
    if (sent) onRefused();
    return givenUp;
  }
  /** Asks whose session it is, and helps the refused requests on or tells why they cannot be. */
  function ask() {
    void config.askSession().then(function (session) {
      // SECURITY: nothing is sent again for anybody else.
      if (session === 'same') return sendAgain() && tell({});
      var refusal = { status: 401, errorCode: HVLI_TOKEN_REFUSED, session: session };
      if (refused.size > 0) tell(hvliSignInRefusal(refusal, config));
    });
  }
  function failed(answer, request) {
    var asked = hvliAskedTypes(ns, request);
    if (!asked) return;
    if (answer.status === 401 && config.askSession) {
      refused.set(asked.names.join(), request);
      return ask();
    }
    forget(asked);
    var errorCode = answer.responseJSON && answer.responseJSON.errorCode;
    tell(hvliSignInRefusal({ status: answer.status, errorCode: errorCode }, config));
  }
  /** Fetches the two scripts that change a form to a newer version of its type, and goes on when both are there. */
  function withUpgradeScripts(goOn) {
    var load = (name, done) =>
      ns.loadJs(core.libraryUrl + name + core.pluginCacheBuster, (error) => error || done());
    // WHY: fetched at the save by H5P itself, a script that fails twice leaves every later save waiting for it, because
    // H5P's own callback throws before `loadJs` has forgotten the failure. The second reads the first as it starts.
    load('/h5p-version.js', () => load('/h5p-content-upgrade-process.js', goOn));
  }

  return {
    sendAgain: sendAgain,
    watch: function (frame) {
      ns = frame.H5PEditor;
      core = frame.H5PIntegration;
      hvliKeepNewestChoice(ns);
      ns.$(frame.document).on('ajaxError', (_event, answer, request) => failed(answer, request));
      // WHY: the scripts of a type, and of the step to a newer version, come with script elements. H5P goes no further
      // when one fails, and only the capture phase hears of it.
      var onError = (event) => void (waiting && event.target.tagName === 'SCRIPT' && tell({}));
      frame.addEventListener('error', onError, true);
    },
    getContent: function (onContent, onFailed) {
      var save = (waiting = { onFailed: onFailed });
      var editor = getEditor();
      var type = editor.getLibrary();
      if (hvliNeedsUpgrade(ns, editor)) withUpgradeScripts(handOver);
      else handOver();

      function handOver() {
        if (waiting !== save) return;
        // WHY: another type of activity chosen while the scripts came would be stored with this form's values.
        if (editor.getLibrary() !== type) return tell({});
        editor.getContent(
          function (content) {
            if (waiting !== save) return;
            waiting = undefined;
            onContent(content);
          },
          () => void (waiting === save && tell({})),
        );
        // WHY: behind the mark of a type that was refused before, H5P only waits and sends no request that could fail.
        if (waiting === save && refused.size > 0) ask();
      }
    },
  };
}
