/**
 * editorUnsaved — knows whether the form holds work that is not stored, and lets the browser ask before the page is left
 * with it.
 *
 * Why: closing the tab, reloading or following a link would throw the work away without a word (D-248). A browser asks in
 *      its own words, and only when a page's `beforeunload` handler calls `preventDefault`. H5P's editor fills in values by
 *      itself while a form is built, so "the values differ from the stored ones" would ask an author who has done
 *      nothing. What counts is therefore what has happened since the person's first act in the form.
 * Spec: UD-006, PROD-003, H5P-006
 * Invariants:
 *   - There is unsaved work when the person has typed, pasted, cut or dropped something since the last stored save, or
 *     when H5P's values differ (./editorFormValues.js) from the picture of them: taken at the person's first click or key
 *     press in the form, and replaced by what was sent when a save is stored. Before that first act nothing is unsaved,
 *     and no `beforeunload` handler exists.
 *   - On a slow line H5P still fetches content types, and fills in values, after the person's first act. Meanwhile the
 *     picture follows the values, and four things count as the person's: typing, pasting, cutting and dropping; what a
 *     click or a key changes at once; what has changed between the press of the pointer and its release, as when a row
 *     is dragged; and an uploaded file, whenever it arrives. A value that H5P fills in between a press and its release
 *     is counted with them, unless ./editorFormValues.js leaves it out of a reading: a question too many.
 *   - What H5P carries out later than at once after a click, a key or the release, and that is no upload, is not counted
 *     during that time. The picture takes it over, so it stays uncounted also when the form is complete.
 *   - That ends when H5P has everything, when the requests for what is missing have failed, or when nothing has arrived
 *     for ten seconds. From then on every change counts, also one that H5P makes late: a question too many is better than
 *     work that is lost without one.
 *   - Only a person's own events count (`isTrusted`), not those H5P's scripts send.
 *   - A save that runs, is refused or fails changes nothing: the work is unsaved until the server has stored it. What is
 *     typed or changed while the save runs stays unsaved after it.
 *   - Nothing is stored in the browser, and nothing is sent anywhere.
 * Collaborators: ./editorPage.js (tells it when the form is ready, sent and stored), ./editorSaveAnswers.js (a stored new
 *   version), ./editorStart.js (`hvliEditorCanSave`), ./editorFormValues.js (reads and compares),
 *   ../editorPage.ts (loads it), apps/web/src/features/activity/useFullPageLinks.ts (the portal's links load a page in
 *   full, so that this is asked).
 * Tests: apps/server/test/h5p/render/editorUnsavedScript.test.ts, apps/server/test/h5p/render/editorUnsavedSlowly.test.ts,
 *   apps/server/test/h5p/render/editorUnsavedSigns.test.ts, apps/server/test/h5p/editorUnsaved.browser.int.test.ts,
 *   apps/server/test/h5p/editorUnsavedTypes.browser.int.test.ts,
 *   apps/server/test/h5p/editorUnsavedWhileBuilding.browser.int.test.ts,
 *   apps/server/test/h5p/editorUnsavedFailedFetch.browser.int.test.ts,
 *   apps/server/test/h5p/editorUnsavedCanvas.browser.int.test.ts, apps/server/e2e/unsavedWork.e2e.test.ts
 */
'use strict';
/* exported hvliFollowUnsaved */
/* global hvliEditorCanSave -- from ./editorStart.js, loaded before this file */
/* global hvliFormValues -- from ./editorFormValues.js, loaded before this file */

/** How long H5P may wait for a content type while nothing arrives, in milliseconds; after that it will not come. */
var HVLI_NOTHING_ARRIVES = 10000;

/** What H5P's editor still waits for before its form is complete, as one text; empty when it waits for nothing. */
function hvliAwaited(editor) {
  if (!hvliEditorCanSave(editor)) return 'form';
  // UPSTREAM: https://github.com/h5p/h5p-editor-php-library/blob/ab2daa18bd61b19e7f8729e22eec88f3b637a868/scripts/h5peditor.js
  // `loadLibrary` puts 0 for a content type into `libraryCache` when it asks for it, and leaves it there when the request
  // fails (./editorTypeRequests.js sends it again or takes the 0 away); `libraryRequested` marks the type in
  // `libraryLoaded` once its scripts have run. Can be removed when H5P's editor says itself that its form is complete.
  var frame = editor.iframeWindow;
  var ns = frame.H5PEditor;
  var requests = (ns.$ && ns.$.active) || 0;
  var loaded = ns.libraryLoaded || {};
  var cache = ns.libraryCache || {};
  var types = Object.keys(cache).filter((name) => cache[name] !== 0 && !loaded[name]);
  if (types.length === 0 && requests === 0 && !frame.document.querySelector('.h5peditor-loading')) return '';
  var scripts = (frame.H5PIntegration && frame.H5PIntegration.loadedJs) || [];
  return JSON.stringify([types, requests, scripts.length]);
}

/**
 * Follows the work in the form.
 * @param getEditor - Gives the `H5PEditor.Editor`, or undefined before it exists.
 * @returns `watch()` once the form is ready, `sent()` when a save starts, `stored()` when that save, or a new version
 *   with the same content, is stored, and `isUnsaved()`.
 */
function hvliFollowUnsaved(getEditor) {
  var picture;
  var values = hvliFormValues(getEditor);
  var read = values.read;
  /** What H5P waits for, and since when nothing of it has arrived. */
  var awaited = { what: '', since: 0 };
  /** Whether the picture still follows the values H5P fills in. */
  var filling = false;
  /** The values at the person's last press of the pointer, while the picture follows them. */
  var atPress;
  /** Whether the person has typed, pasted, or changed what the picture followed, since the last stored save. */
  var typed = false;
  var sending = {};

  /** Whether H5P still fills in values, because something it waits for can still come. */
  function isBuilding() {
    var what = hvliAwaited(getEditor());
    if (what !== awaited.what) awaited = { what: what, since: Date.now() };
    return what !== '' && Date.now() - awaited.since < HVLI_NOTHING_ARRIVES;
  }
  /** Keeps the time while H5P builds the form, so that it is known at the person's first act. */
  function keepTime() {
    if (isBuilding()) setTimeout(keepTime, 250);
  }
  function isUnsaved() {
    if (typed || picture === undefined) return typed;
    return filling ? values.hasNewUpload(read(), picture) : !values.same(read(), picture);
  }
  function ask(event) {
    if (!isUnsaved()) return;
    event.preventDefault();
    // WHY: browsers from before 2024 ask only when the event has a return value.
    event.returnValue = true;
  }
  function count() {
    typed = true;
    sending.typed = true;
    window.addEventListener('beforeunload', ask);
  }
  /** Takes over the values H5P has filled in, and counts a file the person has uploaded. */
  function takeOver(now) {
    if (now === undefined) return;
    if (values.hasNewUpload(now, picture)) count();
    picture = now;
  }
  /** Lets the picture follow H5P until nothing more can come and two readings in a row are the same. */
  function follow(last) {
    if (!filling) return;
    var building = isBuilding();
    var now = building ? undefined : read();
    takeOver(now);
    if (!building && now === last) filling = false;
    else setTimeout(() => follow(now), 250);
  }
  function setPicture(taken, stillBuilding) {
    picture = taken;
    var following = filling;
    filling = stillBuilding;
    if (filling && !following) follow();
  }
  /** Counts what differs from `before` as soon as H5P has handled the event that is under way. */
  function countChangeSince(before) {
    if (before !== undefined) setTimeout(() => values.same(read(), before) || count(), 0);
  }
  function act(event) {
    if (!event.isTrusted) return;
    window.addEventListener('beforeunload', ask);
    values.noteTexts();
    // WHY: asked at every act, so that the ten seconds run from when the last thing arrived.
    var building = isBuilding();
    if (picture === undefined) setPicture(read(), building);
    var before = filling ? read() : undefined;
    if (event.type === 'pointerdown') atPress = before;
    // WHY: what differs as soon as H5P has handled the click is the person's own change, such as a new row.
    countChangeSince(before);
  }
  function release(event) {
    if (!event.isTrusted) return;
    // WHY: H5P moves a row of a list while the pointer moves, and a piece on a slide when it is let go.
    countChangeSince(atPress);
    atPress = undefined;
  }
  function type(event) {
    if (event.isTrusted) count();
  }
  return {
    isUnsaved: isUnsaved,
    watch: function () {
      var form = getEditor().iframeWindow.document;
      // WHY: the capture phase comes before H5P's own handlers, so the picture is from before the click does anything.
      // A screen reader may send a click with no pointer before it.
      ['pointerdown', 'keydown', 'click'].forEach((name) => form.addEventListener(name, act, true));
      form.addEventListener('pointerup', release, true);
      // WHY: a field for formatted text handles the typing itself and sends only the first of the two.
      // It also handles what is pasted, cut and dropped, with an event for each.
      ['beforeinput', 'input', 'paste', 'cut', 'drop'].forEach((name) =>
        form.addEventListener(name, type, true),
      );
      keepTime();
    },
    sent: function () {
      var now = read();
      // WHY: a file that is sent with this save is stored with it, so it must not be found as a new one afterwards.
      if (filling) takeOver(now);
      sending = { picture: now, typed: false, building: isBuilding() };
    },
    stored: function () {
      typed = sending.typed;
      setPicture(sending.picture, sending.building);
    },
  };
}
