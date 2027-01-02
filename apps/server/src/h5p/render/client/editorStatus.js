/**
 * editorStatus — the one status line under the editor: what it says, what that is about, and the link to sign in that
 * comes and goes with it.
 *
 * Why: a refused save, a refused content type and a form that is opening take turns on the same line, and two of them can
 *      say the same words. What a refused content type said is over once the type is asked for again. What a refused save
 *      said stays until the next save, because nothing is stored yet (D-249). So the line remembers who said what, and
 *      never tells a save's text from a content type's by the words.
 * Spec: UD-013, AUTH-003, H5P-007
 * Invariants:
 *   - What a refused save said stands until the next save: when a later text about a content type or about a form that is
 *     opening has done its work, the save's text comes back, with its link. A notice about a field takes its place. That
 *     nothing is stored is true all the while; who is signed in may have changed since.
 *   - A text is written as text, never as markup.
 *   - The link to sign in shows only beside a text that asks for it; Canvas's page has no such link.
 * Collaborators: ./editorPage.js (the only user), ../editorPage.ts (the line, the link and the texts).
 * Tests: apps/server/test/h5p/render/editorStatusScript.test.ts,
 *   apps/server/test/h5p/editorNewLoginSaves.browser.int.test.ts
 */
'use strict';
/* exported hvliStatusLine */

/**
 * Takes charge of the page's status line.
 * @param line - The element with the polite live region.
 * @param signIn - The element with the link to sign in, in the portal only.
 * @param messages - The page's texts `loading` and `saving`.
 * @returns `say(text, signedOut)`; `shows(texts)`; `saving()`, `notSaved(text, signedOut)` for a save;
 *   `typeRefused(refusal)`, `typeAskedFor(ready)` for a content type; `opening()` and `opened()` for the form.
 */
function hvliStatusLine(line, signIn, messages) {
  /** What the last save was refused with, until the next one. */
  var refusedSave;
  /** Whether the line is about a refused content type now. */
  var aboutType = false;

  function say(text, signedOut) {
    aboutType = false;
    line.textContent = text;
    if (signIn) signIn.hidden = !signedOut;
  }
  function backToSave() {
    if (refusedSave) say(refusedSave.text, refusedSave.signedOut);
    else say('');
  }
  return {
    say: say,
    shows: (texts) => texts.includes(line.textContent),
    saving: function () {
      refusedSave = undefined;
      say(messages.saving);
    },
    notSaved: function (text, signedOut) {
      refusedSave = { text: text, signedOut: signedOut };
      say(text, signedOut);
    },
    typeRefused: function (refusal) {
      say(refusal.statusText, refusal.signedOut);
      aboutType = true;
    },
    typeAskedFor: function (ready) {
      if (!aboutType) return;
      if (ready) backToSave();
      else say(messages.loading);
    },
    opening: () => say(messages.loading),
    opened: function () {
      if (aboutType || line.textContent === messages.loading) backToSave();
    },
  };
}
