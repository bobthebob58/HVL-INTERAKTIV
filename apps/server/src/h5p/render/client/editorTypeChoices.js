/**
 * editorTypeChoices — lets an answer with a content type reach H5P's form only when the author has not chosen again in the
 * same place since.
 *
 * Why: H5P fetches a content type when it is chosen, and builds its empty fields when the answer comes, whatever the author
 *      has done meanwhile. An answer that comes late, on a slow line or because its request was sent again after a new login
 *      (./editorTypeRequests.js, D-249), would replace a newer choice and the text written in it, without a word.
 * Spec: AUTH-003, H5P-006, H5P-007
 * Invariants:
 *   - Each choice in a piece (another type, none, a pasted piece), and each choice of the activity's own type, counts.
 *     An answer acts for the newest choice in its place only, and for an older one it does nothing.
 *   - An answer to the newest choice always acts, so a piece nobody has touched since its type was refused is filled in.
 *   - H5P still keeps the content type of a passed-over answer, so choosing that type again needs no new request.
 *   - Requests that no choice has made, such as those of a save and of a content type's own editor, are left alone.
 * Collaborators: ./editorTypeRequests.js (calls it with H5P's frame, before H5P builds a form), H5P's h5peditor.js,
 *   h5peditor-library.js and h5peditor-library-selector.js (the pinned editor, D-022).
 * Tests: apps/server/test/h5p/render/editorTypeChoicesScript.test.ts,
 *   apps/server/test/h5p/editorNewestChoice.browser.int.test.ts
 */
'use strict';
/* exported hvliKeepNewestChoice */

/**
 * Makes H5P's editor pass over the answers to choices that are no longer the newest in their place.
 * @param ns - The `H5PEditor` of H5P's frame.
 */
function hvliKeepNewestChoice(ns) {
  /** The newest choice of each piece, and of the activity's own selector. */
  var newest = new WeakMap();
  /** Says whether the choice that is being made is still the newest; only while H5P makes it. */
  var choosing;
  // UPSTREAM: https://github.com/h5p/h5p-editor-php-library/blob/ab2daa18bd61b19e7f8729e22eec88f3b637a868/scripts/h5peditor-library.js
  // `Library.loadLibrary`, and `LibrarySelector.loadSemantics` in h5peditor-library-selector.js, hand `ns.loadLibrary` a
  // callback that resets the values and builds the fields without asking what is chosen now. This file can be removed
  // when both callbacks ask.
  var fetchType = ns.loadLibrary;
  ns.loadLibrary = function (name, callback) {
    var isNewest = choosing;
    // WHY: an answer H5P has already comes at once, and builds fields that ask for types of their own.
    choosing = undefined;
    fetchType.call(ns, name, function (semantics) {
      if (!isNewest || isNewest()) callback(semantics);
    });
  };
  function follow(place, method, prepare) {
    var choose = place[method];
    place[method] = function () {
      if (prepare) prepare(this);
      var choice = {};
      newest.set(this, choice);
      choosing = () => newest.get(this) === choice;
      try {
        return choose.apply(this, arguments);
      } finally {
        choosing = undefined;
      }
    };
  }
  follow(ns.Library.prototype, 'loadLibrary');
  // WHY: H5P takes its «loading» text away in the callback, so the one of a passed-over answer would stay.
  var clear = (selector) => selector.$parent.children('.h5peditor-loading').remove();
  follow(ns.LibrarySelector.prototype, 'loadSemantics', clear);
}
