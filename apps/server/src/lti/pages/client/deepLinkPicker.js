/**
 * deepLinkPicker — the script of the Deep Linking picker: keeps the ltik in memory, sends the author's choice to the
 * server with it, and posts the signed answer back to Canvas.
 *
 * Why: LTI-005 ends with a form post of the signed JWT to `deep_link_return_url`. The ltik arrives in the address
 *      bar (LTI-003 step 1); this script takes it into a variable and removes it from the URL at once (step 2), then
 *      uses it only as `Authorization: Bearer` (step 3), so it never travels in a cookie, a URL or storage.
 * Spec: LTI-005, LTI-003, PROD-005, PROD-011, UD-013
 * Invariants:
 *   - Dismissing the formative-use notice (PROD-011) hides it, moves focus to the heading and records the dismissal
 *     with the Bearer ltik (`PUT /api/me/notices/formative-use`).
 *   - The ltik lives in this function's closure only (ESLint forbids storage APIs and cookies in this folder); the
 *     one other script that gets it is the list update's (./deepLinkRefresh.js), through its fixed `start` (D-201).
 *   - The form is looked up when it is submitted, not at load: the list update may have replaced it, or made it
 *     where the list was empty (D-201).
 *   - The answer is posted only to an http(s) URL; the server already checked it (D-061), this is a second check.
 *   - Progress is written as text into the `role="status"` region. A problem goes into the error summary below the
 *     heading, which is shown and takes focus (UD-013): "nothing chosen" links to the first choice, and the
 *     choices' fieldset gets `aria-invalid` and `aria-describedby` until the next submit. Texts come from the
 *     page's `data-msg-*` attributes, which the server filled from the locale files.
 *   - A refusal because a chosen activity is no longer offered (`hvl:deep-link-choice-gone`, D-210) goes into the
 *     same summary. SECURITY: of the answer's body only the code is read; the activity is named by the label of the
 *     one ticked choice in this page's own list, and with several ticked by none. A 401 or 403 status says that
 *     the visit has ended.
 * Collaborators: ../deepLinkPickerPage.ts (markup and data attributes), ../deepLinkPickerList.ts (the form),
 *   ./deepLinkRefresh.js, ../../deepLinking/deepLinkRoutes.ts.
 * Tests: apps/server/test/lti/pages/deepLinkPicker.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkRefreshChoice.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkPickerGone.browser.test.ts,
 *   apps/server/test/lti/deepLinking/deepLinking.int.test.ts, apps/server/e2e/deepLinking.e2e.test.ts
 */
(function deepLinkPicker() {
  'use strict';
  var url = new URL(window.location.href);
  var ltik = url.searchParams.get('ltik');
  if (url.searchParams.has('ltik')) {
    url.searchParams.delete('ltik');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  }
  var notice = document.getElementById('formative-notice');
  var dismiss = notice && notice.querySelector('button[data-notice-version]');
  if (dismiss && ltik) {
    dismiss.addEventListener('click', function () {
      notice.hidden = true;
      // A11Y: the button disappears with the notice, so focus goes to the page heading, not to the document start.
      document.querySelector('h1').focus();
      fetch('/api/me/notices/formative-use', {
        method: 'PUT',
        headers: { Authorization: 'Bearer ' + ltik, 'Content-Type': 'application/json' },
        body: JSON.stringify({ version: Number(dismiss.dataset.noticeVersion) }),
        credentials: 'omit',
      }).catch(function () {
        // WHY: the notice is gone for this page either way; it shows again next time, which is harmless.
      });
    });
  }
  if (!ltik) return;
  if (window.hvliDeepLinkRefresh) window.hvliDeepLinkRefresh.start(ltik);
  var data = document.body.dataset;
  var status = document.getElementById('deep-link-status');
  var summary = document.getElementById('deep-link-errors');
  var problem = document.getElementById('deep-link-error');
  var choices = null;
  var button = null;
  var GONE = 'hvl:deep-link-choice-gone';

  /** Clears the summary and the fieldset's error state. */
  function clearProblem() {
    summary.hidden = true;
    problem.textContent = '';
    choices.removeAttribute('aria-invalid');
    choices.removeAttribute('aria-describedby');
  }

  /**
   * Shows one problem in the summary and moves focus there.
   * @param {string} text - What is wrong and what to do.
   * @param {HTMLInputElement | null} field - The field it is about; the summary links to it.
   */
  function report(text, field) {
    status.textContent = '';
    problem.textContent = '';
    if (field) {
      var link = document.createElement('a');
      link.href = '#' + field.id;
      link.textContent = text;
      var fieldId = field.id;
      link.addEventListener('click', function (event) {
        // A11Y: move focus to the field itself; a fragment link alone would only scroll to it. It is looked up now:
        // a list update may have rebuilt it, or removed it, and then the first that can be chosen takes it (D-201).
        event.preventDefault();
        var target =
          document.getElementById(fieldId) ||
          document.querySelector('input[name="contentId"]:not(:disabled)');
        if (target) target.focus();
      });
      problem.appendChild(link);
      choices.setAttribute('aria-invalid', 'true');
      choices.setAttribute('aria-describedby', problem.id);
    } else {
      problem.textContent = text;
    }
    summary.hidden = false;
    summary.focus();
  }

  function postToPlatform(returnUrl, jwt) {
    var answer = document.createElement('form');
    answer.method = 'post';
    answer.action = returnUrl;
    var field = document.createElement('input');
    field.type = 'hidden';
    field.name = 'JWT';
    field.value = jwt;
    answer.appendChild(field);
    document.body.appendChild(answer);
    answer.submit();
  }

  /** The message for a choice no longer offered: titled from this page's own label when one choice is ticked. */
  function goneMessage(inputs) {
    var label =
      inputs.length === 1 ? document.querySelector('label[for="' + CSS.escape(inputs[0].id) + '"]') : null;
    if (!label) return data.msgGone;
    var title = label.textContent;
    // WHY: a function, so a `$&` or `$'` in a title is written as it is, not read as a replacement pattern.
    return data.msgGoneTitled.replace('{{title}}', function () {
      return title;
    });
  }

  /** Reads a refusal's status and machine code, so refusals can be told apart; its other fields are not used. */
  function refusal(response) {
    var error = new Error('refused');
    error.status = response.status;
    return response.json().then(
      function (body) {
        error.code = body && typeof body.errorCode === 'string' ? body.errorCode : '';
        throw error;
      },
      function () {
        throw error;
      },
    );
  }

  function failed(error, inputs) {
    button.disabled = false;
    var text = data.msgFailed;
    // WHY: 401 or 403 means the ltik no longer places a choice: the visit has ended, and trying again cannot help.
    if (error && (error.status === 401 || error.status === 403)) text = data.msgEnded;
    else if (error && error.code === GONE) text = goneMessage(inputs);
    report(text, null);
  }

  document.addEventListener('submit', function (event) {
    var form = event.target;
    if (!(form instanceof HTMLFormElement) || form.id !== 'deep-link-form') return;
    event.preventDefault();
    choices = form.querySelector('fieldset');
    button = form.querySelector('button[type="submit"]');
    var inputs = form.querySelectorAll('input[name="contentId"]:checked');
    var chosen = Array.prototype.map.call(inputs, function (input) {
      return input.value;
    });
    if (chosen.length === 0) {
      report(data.msgNone, form.querySelector('input[name="contentId"]:not(:disabled)'));
      return;
    }
    clearProblem();
    button.disabled = true;
    status.textContent = data.msgSending;
    fetch(data.responseUrl, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + ltik,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ contentIds: chosen }),
      credentials: 'omit',
      cache: 'no-store',
    })
      .then(function (response) {
        if (!response.ok) return refusal(response);
        return response.json();
      })
      .then(function (answer) {
        // SECURITY: never post the signed answer to a `javascript:` or `data:` URL, whatever the server said.
        if (typeof answer.jwt !== 'string' || !/^https?:\/\//i.test(String(answer.returnUrl))) {
          throw new Error('malformed');
        }
        postToPlatform(answer.returnUrl, answer.jwt);
      })
      .catch(function (error) {
        failed(error, inputs);
      });
  });
})();
