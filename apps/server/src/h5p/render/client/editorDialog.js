/**
 * editorDialog — the editor page's modal question to the author: builds a native <dialog> from texts and choices, keeps
 * the keyboard in it while it is open, and tells which choice was made.
 *
 * Why: a save can meet two questions, a structural edit that resets other people's progress (./editorSaveChoice.js) and a
 *      form that is older than the stored activity (./editorOutdated.js), and they must behave alike. The editor page is
 *      always framed (the portal's Rediger (Edit) tab and Canvas), where a native modal dialog is modal only inside
 *      the frame, so Tab and Shift+Tab stay in the dialog, and focus is taken back only when the H5P editor's own iframe
 *      takes it (D-093).
 * Spec: PROD-013, UD-006, UD-004, UD-030
 * Invariants:
 *   - Every text is written as text, never as markup; the dialog is named by its heading and described by its
 *     explanation, and a note describes the choice it is about or, when it is about none, the dialog.
 *   - The last choice is `cancel`: focus starts on it, Escape does the same, and so does any close without a choice.
 *   - The promise resolves in the dialog's `close` handler, after the dialog has been removed; the caller re-enables
 *     «Lagre» (Save), focuses it and only then announces the outcome (the status region is inert while the
 *     dialog is open).
 *   - The whole question is in view when it opens: the editor's frame, which holds it, is scrolled into the window.
 *   - Only a focus move into an IFRAME of this page is undone; focus that leaves for the page around ours is left
 *     alone, so keys typed there never land in the dialog.
 *   - `hvli:modal-open` and `hvli:modal-closed` go to the parent on our own origin only, so the portal's activity
 *     page can make its own controls inert (apps/web/src/messaging/frameMessages.ts).
 *   - No storage, no cookies; the functions touch only the dialog they build and the window's own listeners.
 * Collaborators: ./editorSaveChoice.js and ./editorOutdated.js (the two questions), ./editorLostFiles.js and
 *   ./editorPage.js (`hvliChoiceElement`, `hvliTellFramer`), ../../../http/pages/assets/editorSaveChoice.css (the look),
 *   ../editorPage.ts (loads it before them).
 * Tests: apps/server/test/h5p/render/editorSaveChoiceScript.test.ts, apps/server/test/h5p/render/editorOutdatedScript.test.ts,
 *   apps/server/test/learningDesign/safeEditing/saveChoiceKeyboard.browser.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/outdatedRoundTrip.browser.int.test.ts,
 *   apps/server/a11y/axeSaveOutdated.a11y.test.ts
 */
'use strict';
/* exported hvliChoiceElement, hvliTellFramer, hvliBuildDialog, hvliAskInDialog */

/** The messages the dialog posts to the page that frames the editor. */
var HVLI_MODAL_OPEN = 'hvli:modal-open';
var HVLI_MODAL_CLOSED = 'hvli:modal-closed';

/** Makes an element with text (never markup) and attributes. */
function hvliChoiceElement(tag, text, attributes) {
  var made = document.createElement(tag);
  if (text) made.textContent = text;
  Object.keys(attributes || {}).forEach((name) => made.setAttribute(name, attributes[name]));
  return made;
}

/**
 * Builds the dialog: a heading, the explanation, a note when there is one, and the buttons.
 * @param view - `{ id, title, body, note, noteFor, choices }`: `id` begins every ID in the dialog, `noteFor` is the value
 *   of the choice the note is about, and `choices` is a list of `{ value, label }` that ends with `cancel`.
 * @returns `{ dialog, buttons }`, not in the page yet.
 */
function hvliBuildDialog(view) {
  var ids = { title: view.id + '-title', text: view.id + '-text', note: view.id + '-note' };
  var dialog = hvliChoiceElement('dialog', '', {
    id: view.id,
    class: 'hvl-save-choice',
    'aria-labelledby': ids.title,
    'aria-describedby': view.note && !view.noteFor ? ids.text + ' ' + ids.note : ids.text,
  });
  // WHY: `method="dialog"` closes the dialog with the pressed button's value, without a navigation that
  // `form-action 'self'` would govern.
  var form = hvliChoiceElement('form', '', { method: 'dialog' });
  form.append(hvliChoiceElement('h2', view.title, { id: ids.title }));
  form.append(hvliChoiceElement('p', view.body, { id: ids.text }));
  if (view.note) form.append(hvliChoiceElement('p', view.note, { id: ids.note }));
  var row = form.appendChild(hvliChoiceElement('p', '', { class: 'hvl-save-choice-actions' }));
  var buttons = view.choices.map(function (choice) {
    var attributes = { value: choice.value, id: view.id + '-' + choice.value };
    if (choice.value === 'cancel') Object.assign(attributes, { autofocus: '', class: 'hvl-secondary' });
    // A11Y: WCAG 2.4.6, 3.3.2: the note says what the choice does, read with its button.
    if (view.note && choice.value === view.noteFor) attributes['aria-describedby'] = ids.note;
    return row.appendChild(hvliChoiceElement('button', choice.label, attributes));
  });
  dialog.append(form);
  return { dialog: dialog, buttons: buttons };
}

/**
 * A11Y: WCAG 2.1.2, 2.4.3: Tab and Shift+Tab wrap inside the dialog; natively they leave the framed page.
 * @returns The listener's remover.
 */
function hvliWrapTab(dialog, buttons) {
  var wrap = function (event) {
    if (event.key !== 'Tab' || !dialog.open) return;
    var at = buttons.indexOf(document.activeElement);
    // WHY: a click on the dialog's text focuses the dialog itself (Chromium), and Shift+Tab from there would leave.
    var to = at === -1 ? (event.shiftKey ? buttons.length - 1 : 0) : undefined;
    if (event.shiftKey && at === 0) to = buttons.length - 1;
    if (!event.shiftKey && at === buttons.length - 1) to = 0;
    if (to === undefined) return;
    event.preventDefault();
    buttons[to].focus();
  };
  document.addEventListener('keydown', wrap, true);
  return () => document.removeEventListener('keydown', wrap, true);
}

/** Takes focus back to `home` when a script in the inert H5P editor iframe took it; returns the listener's remover. */
function hvliGuardFrameFocus(dialog, home) {
  // WHY: Chromium lets a script inside the inert editor iframe focus its own fields, and Escape then goes to that
  // frame. Focus that left for the page around ours (Rediger tab, Canvas) is that page's to manage.
  var guard = function () {
    setTimeout(function () {
      var active = document.activeElement;
      if (!dialog.open || !active || active.tagName !== 'IFRAME') return;
      window.focus();
      home.focus();
    }, 0);
  };
  window.addEventListener('blur', guard);
  return () => window.removeEventListener('blur', guard);
}

/**
 * A11Y: WCAG 2.4.11: scrolls the page around the editor so that this whole frame is in view, and the question with it.
 * WHY: the browser puts a modal dialog in the middle of its frame and never scrolls the page around the frame to it, so the
 *      question could open above the window or behind the page's own bar. Nothing happens in a page of another origin.
 */
function hvliShowFrame() {
  var frame = window.frameElement;
  if (frame && frame.scrollIntoView) frame.scrollIntoView({ block: 'nearest' });
}

/** Tells the page that frames the editor (our own origin only), e.g. that the dialog opened or closed. */
function hvliTellFramer(message) {
  // SECURITY: the target origin is ours, so a foreign page around ours (Canvas) never receives it.
  if (window.parent !== window) window.parent.postMessage(message, location.origin);
}

/**
 * Shows the dialog and resolves with the value of the choice that was made, `cancel` for any other close.
 * @param view - As for {@link hvliBuildDialog}.
 * @returns A promise of the choice; the dialog is gone from the page when it resolves.
 */
function hvliAskInDialog(view) {
  var made = hvliBuildDialog(view);
  var dialog = made.dialog;
  var cancel = made.buttons[made.buttons.length - 1];
  var unwrap = hvliWrapTab(dialog, made.buttons);
  return new Promise(function (resolve) {
    var unguard = function () {};
    dialog.addEventListener('close', function () {
      var value = dialog.returnValue;
      unwrap();
      unguard();
      dialog.remove();
      hvliTellFramer({ type: HVLI_MODAL_CLOSED });
      resolve(view.choices.some((choice) => choice.value === value) ? value : 'cancel');
    });
    document.body.append(dialog);
    hvliTellFramer({ type: HVLI_MODAL_OPEN });
    hvliShowFrame();
    dialog.showModal();
    // WHY: autofocus applies in showModal; focusing again makes sure even when a frame held focus before.
    cancel.focus();
    unguard = hvliGuardFrameFocus(dialog, cancel);
  });
}
