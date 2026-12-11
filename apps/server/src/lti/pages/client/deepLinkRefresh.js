/**
 * deepLinkRefresh — the picker's list update (D-201): after the teacher used «Lag ny aktivitet» (Make a new
 * activity), it asks for the list region again when the page comes back, or when «Oppdater lista» (Update the
 * list) is pressed, and says in the box's status line (`#deep-link-refresh-status`, under the button) what
 * changed.
 *
 * Why: the teacher makes the activity in a new tab of the portal. Back in Canvas, the picker must show it without a
 *      reload: the ltik left the address when the page loaded (LTI-003). How the answer changes the page is
 *      ./deepLinkListMerge.js; this script decides when to ask, asks, and reports.
 * Spec: LTI-005, LTI-003, UD-013
 * Invariants:
 *   - It runs in the head, before `<body>` exists (D-218): `start` listens on `document` at once; the region, status
 *     line, `document.body.dataset` and the first list (`known`, `last`) are read once the document is parsed, and a
 *     press made before that is answered then. Without the box (link, button, status line) it does nothing.
 *   - The ltik reaches this script only through `start(ltik)`, called once by ./deepLinkPicker.js; it is kept in
 *     this closure and sent only as `Authorization: Bearer`, without cookies (ESLint forbids storage in this folder).
 *   - Coming back (visible again, or focused) asks only after the box's link was used (click or middle click); one
 *     request at a time; none while a choice is being sent. The button always asks.
 *   - An answer that is refused or is not the list region leaves the list as it was and says the update failed.
 *     A 401 or 403 says instead that the visit from Canvas has ended (D-210): trying again cannot help, so the page
 *     asks no more, and a press of the button is answered with the same message.
 *   - If nothing is chosen, the first (newest) activity that is new since the page opened and just became choosable
 *     is chosen. The status says, once: which was chosen; that new ones are marked; that the list changed; or, after
 *     a press of the button only, that nothing is new.
 *   - An automatic update that finds nothing leaves the status as it was, so the message naming the chosen activity
 *     stays. A press always gets an answer: the status is emptied at the press, and a press made while an update
 *     runs is answered by that update. The same message again is emptied first and written a moment later; a newer
 *     message or a press cancels that write, so an older message never shows over a newer one.
 * Collaborators: ./deepLinkListMerge.js, ./deepLinkPicker.js, ../deepLinkCreateBox.ts (link and button),
 *   ../deepLinkPickerPage.ts (data attributes), ../../deepLinking/deepLinkListRoute.ts.
 * Tests: apps/server/test/lti/pages/deepLinkRefresh.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkRefreshEnded.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkRefreshTriggers.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkRefreshChoice.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkRefreshStatus.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkPickerFirstMoment.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkPickerEarlyPress.browser.test.ts, apps/server/e2e/pickerCreateNew.e2e.test.ts
 */
(function deepLinkRefresh() {
  'use strict';
  var lists = window.hvliDeepLinkListMerge;
  var started = false;

  /** Runs `then` once the document has been parsed: at once if it is, else at DOMContentLoaded. */
  function whenParsed(then) {
    if (document.readyState !== 'loading') then();
    else document.addEventListener('DOMContentLoaded', then, { once: true });
  }

  /** Whether an event's target is, or is inside, an element matching `selector`. */
  function on(event, selector) {
    return event.target instanceof Element && event.target.closest(selector) !== null;
  }

  function start(ltik) {
    if (started || !ltik || !lists) return;
    started = true;
    // WHY: this script runs before the body exists (D-218); these are set once the document has been parsed.
    var region, status, data, known, last;
    whenParsed(function () {
      var box = document.querySelector('a[data-create-link]') && document.getElementById('deep-link-refresh');
      region = document.getElementById('deep-link-list');
      status = document.getElementById('deep-link-refresh-status');
      if (!box || !region || !status) return;
      data = document.body.dataset;
      known = lists.idsOf(region);
      last = region.cloneNode(true);
    });
    var armed = false;
    var busy = false;
    var pressed = false;
    var ended = false;
    var repeat = null;

    function mark(li) {
      lists.markNew(li, known, data.msgNew);
    }

    /** Ends a repeat still waiting to be written, so it never overwrites a newer message. */
    function cancelRepeat() {
      clearTimeout(repeat);
      repeat = null;
    }

    /** Writes a message; the same text again is emptied first and written a moment later, so it is read out again. */
    function say(text) {
      cancelRepeat();
      if (status.textContent !== text) {
        status.textContent = text;
        return;
      }
      status.textContent = '';
      repeat = setTimeout(function () {
        repeat = null;
        status.textContent = text;
      }, 100);
    }

    /** Merges the answer, keeps focus, chooses if nothing is chosen, and says what changed. */
    function apply(next) {
      var focused = region.contains(document.activeElement) ? document.activeElement : null;
      var focusedId = focused && focused.id;
      var before = lists.idsOf(last);
      var wasSelectable = lists.selectableOf(last);
      var changed = lists.merge(region, last, next, mark);
      last = next;
      lists.restoreFocus(focused, focusedId);
      var fresh = Array.from(lists.idsOf(next)).some(function (id) {
        return !before.has(id);
      });
      // PEDAGOGY: the activity the teacher just published is ready to place; one they chose themselves stays.
      var chosen = lists.preChoose(region, function (id) {
        return !known.has(id) && !wasSelectable.has(id);
      });
      // WHY: a function, so a `$&` or `$'` in a title is written as it is, not read as a replacement pattern.
      if (chosen !== null)
        say(
          data.msgChosen.replace('{{title}}', function () {
            return chosen;
          }),
        );
      else if (fresh) say(data.msgUpdatedNew);
      else if (changed) say(data.msgUpdated);
      else if (pressed) say(data.msgUnchanged);
    }

    function sending() {
      var submit = region.querySelector('button[type="submit"]');
      return Boolean(submit && submit.disabled);
    }

    /** Asks for the list; `press` is true for the button, which always gets an answer. */
    function refresh(press) {
      if (!last) {
        // WHY: a press before the document is parsed is answered once it is, and the first list is known.
        if (document.readyState === 'loading')
          whenParsed(function () {
            refresh(press);
          });
        return;
      }
      if (sending()) return;
      // WHY: once the visit has ended no answer can come, so nothing is asked; a press is told so again (`say`
      //      empties the same message first, so it is read out again).
      if (ended) {
        if (press) say(data.msgEnded);
        return;
      }
      if (press) {
        pressed = true;
        // A11Y: emptied at the press, so the answer is read out even when it is the same as the last one.
        cancelRepeat();
        status.textContent = '';
      }
      // WHY: a press while an update runs is answered by that update (`pressed`); one request at a time.
      if (busy) return;
      busy = true;
      fetch(data.listUrl, {
        headers: { Authorization: 'Bearer ' + ltik, Accept: 'application/json' },
        credentials: 'omit',
        cache: 'no-store',
      })
        .then(function (response) {
          // WHY: 401 or 403 means the ltik no longer opens the list: the visit from Canvas has ended.
          if (response.status === 401 || response.status === 403) ended = true;
          if (!response.ok) throw new Error('refused');
          return response.json();
        })
        .then(function (answer) {
          apply(lists.parse(answer, region.id));
        })
        .catch(function () {
          say(ended ? data.msgEnded : data.msgRefreshFailed);
        })
        .finally(function () {
          busy = false;
          pressed = false;
        });
    }

    function arm(event) {
      if (on(event, 'a[data-create-link]')) armed = true;
    }
    function comeBack() {
      // WHY: nothing can be new before the teacher went to make it; no asking while the tab is hidden (D-201).
      if (armed && document.visibilityState === 'visible') refresh(false);
    }
    // WHY: in the capture phase, so a press is seen even when its event does not bubble or is stopped below.
    document.addEventListener('click', arm, true);
    document.addEventListener('auxclick', arm, true);
    document.addEventListener('visibilitychange', comeBack);
    window.addEventListener('focus', comeBack);
    document.addEventListener('click', function (event) {
      if (on(event, '#deep-link-refresh')) refresh(true);
    });
  }

  // SECURITY: fixed once defined, so no later script can swap `start` for one that keeps the ltik.
  Object.defineProperty(window, 'hvliDeepLinkRefresh', { value: Object.freeze({ start: start }) });
})();
