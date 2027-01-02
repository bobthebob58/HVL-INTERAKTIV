/**
 * editorFormValues — reads what H5P's form holds as one text, and says whether two readings hold the same work.
 *
 * Why: the question about unsaved work (./editorUnsaved.js, D-248) rests on comparing the form with what it held before.
 *      H5P changes some of its values without anybody changing the activity: a piece gets empty texts when it is opened,
 *      and CKEditor writes the HTML of a formatted text its own way when the author clicks in it (without the line
 *      breaks between paragraphs, with `<strong>` for `<b>`, a bare text in a paragraph).
 * Spec: UD-006, H5P-006
 * Invariants:
 *   - Values that hold nothing (an empty text, an empty list or object, null) are left out of a reading, and so are two
 *     things H5P itself writes about a piece when it builds it: its content type's name, and an extra title like its title.
 *   - A stored text and what CKEditor made of it at once are the same work. What CKEditor made is noted before the person
 *     can change it, or not at all: a text whose undo list holds something when it is first seen is compared as it is, so
 *     the worst outcome is one question too many.
 *   - A file the person has just uploaded is known by its address, which ends in `#tmp`. An open form keeps that address
 *     after a save, so an upload is new only when the earlier reading does not hold it.
 *   - Reading H5P's values makes each field check itself. The errors it shows for an empty field belong to a save, so
 *     what stood on screen before the reading is put back at once.
 *   - Nothing is stored in the browser, and nothing is sent anywhere.
 * Collaborators: ./editorUnsaved.js (loaded after this file), ./editorStart.js (`hvliEditorCanSave`), ../editorPage.ts
 *   (loads it), H5P's h5peditor-html.js (the pinned editor, D-022).
 * Tests: apps/server/test/h5p/render/editorFormValuesScript.test.ts, apps/server/test/h5p/render/editorUnsavedScript.test.ts,
 *   apps/server/test/h5p/render/editorUnsavedSigns.test.ts,
 *   apps/server/test/h5p/editorUnsavedTexts.browser.int.test.ts, apps/server/test/h5p/editorUnsavedTypes.browser.int.test.ts
 */
'use strict';
/* exported hvliFormValues */
/* global hvliEditorCanSave -- from ./editorStart.js, loaded before this file */

/** Runs `read`, and puts back the field errors as they were shown in `root` before it. */
function hvliKeepShownErrors(root, read) {
  var boxes = Array.from(root.querySelectorAll('.h5p-errors'), (box) => [box, Array.from(box.childNodes)]);
  var marked = Array.from(root.querySelectorAll('.error'));
  var result = read();
  boxes.forEach((entry) => entry[0].replaceChildren(...entry[1]));
  root.querySelectorAll('.error').forEach((field) => field.classList.remove('error'));
  marked.forEach((field) => field.classList.add('error'));
  return result;
}

/**
 * Leaves out a value that holds nothing (an empty text, an object or a list without content, or null), and what H5P
 * writes about a piece by itself. For `JSON.parse`, which gives the object that holds the value as `this`.
 */
function hvliWithoutEmpty(key, value) {
  if (value === '' || value === null) return undefined;
  // UPSTREAM: https://github.com/h5p/h5p-editor-php-library/blob/ab2daa18bd61b19e7f8729e22eec88f3b637a868/scripts/h5peditor-library.js
  // `loadLibrary` sets a piece's `metadata.contentType` to the type's name in the editor's language when the type has
  // loaded, and the piece's `MetadataForm` (h5peditor-metadata.js) gives it an `extraTitle` like its `title`. No field of
  // the ten content types or their pieces has either name. Can be removed when H5P's editor leaves the metadata of an
  // unchanged piece alone.
  if (key === 'contentType' || (key === 'extraTitle' && value === this.title)) return undefined;
  if (typeof value !== 'object') return value;
  return (Array.isArray(value) ? value : Object.keys(value)).length === 0 ? undefined : value;
}

/**
 * Notes how CKEditor writes each stored text that it opens.
 * @returns `note(H5PEditor)`, to call before the person's act takes effect and before each reading, and `of(html)`, one
 *   text that stands for all the ways in which the same text has been written.
 */
function hvliOpenedTexts() {
  var fields = new Set();
  var seen = new WeakSet();
  var standsFor = new Map();
  var of = (html) => (standsFor.has(html) ? standsFor.get(html) : html);
  function noteSame(stored, now) {
    // WHY: two fields may hold the same stored text and CKEditor write it differently in each, as `<p>` or as `<div>`.
    var kept = of(now);
    var replaced = of(stored);
    standsFor.forEach((text, html) => text === replaced && standsFor.set(html, kept));
    standsFor.set(replaced, kept);
  }
  function noteField(field) {
    // UPSTREAM: https://github.com/h5p/h5p-editor-php-library/blob/ab2daa18bd61b19e7f8729e22eec88f3b637a868/scripts/h5peditor-html.js
    // `value` is the text as it was last read, and `validate` reads it from CKEditor while `ckeditor` is there. Can be
    // removed when H5P's editor keeps a text that nobody has changed as it is stored.
    var ckeditor = field.ckeditor;
    if (!ckeditor || seen.has(ckeditor)) return;
    seen.add(ckeditor);
    if (ckeditor.commands.get('undo').isEnabled) return;
    var stored = field.value;
    var now = field.validate();
    if (typeof stored === 'string' && typeof now === 'string') noteSame(stored, now);
  }
  return {
    note: function (ns) {
      // WHY: CKEditor opens a field a while after the click, and the person may have gone on to another one by then.
      if (ns.Html && ns.Html.current) fields.add(ns.Html.current);
      fields.forEach(noteField);
    },
    of: of,
  };
}

/** The addresses of uploaded files in a reading, each as it stands there. */
function hvliUploadsIn(reading) {
  // UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/H5PEditor.ts
  // `saveContentFile` answers an upload with a `path` that ends in `#tmp`, which H5P's file fields put into the values.
  // The files of an uploaded package have it too; a stored activity has none. Can be removed when H5P's editor says
  // itself that a file was uploaded.
  return reading.match(/"path":"[^"]*#tmp"/g) || [];
}

/**
 * Reads and compares the work in the form.
 * @param getEditor - Gives the `H5PEditor.Editor`, or undefined before it exists.
 * @returns `read()`, H5P's content type and values as one text, or undefined while H5P's editor has no form to read;
 *   `same(a, b)`, whether two readings hold the same work; `hasNewUpload(now, before)`, whether a reading holds an
 *   uploaded file that an earlier one does not; and `noteTexts()`, to call before a person's act takes effect.
 */
function hvliFormValues(getEditor) {
  var texts = hvliOpenedTexts();
  function inForm(run) {
    var editor = getEditor();
    if (!hvliEditorCanSave(editor)) return undefined;
    return hvliKeepShownErrors(editor.iframeWindow.document, function () {
      texts.note(editor.iframeWindow.H5PEditor);
      return run(editor);
    });
  }
  /** A reading in which the same text is written the same way. */
  function alike(reading) {
    return JSON.stringify(
      JSON.parse(reading, function (key, value) {
        return hvliWithoutEmpty.call(this, key, typeof value === 'string' ? texts.of(value) : value);
      }),
    );
  }
  return {
    noteTexts: () => inForm(() => undefined),
    read: () =>
      // WHY: a piece of a branching scenario gets empty texts when it is only opened; nobody has written anything then.
      inForm((editor) =>
        JSON.stringify([
          editor.getLibrary(),
          JSON.parse(JSON.stringify(editor.getParams(true)), hvliWithoutEmpty),
        ]),
      ),
    hasNewUpload: (now, before) =>
      now !== undefined &&
      before !== undefined &&
      hvliUploadsIn(now).some((address) => !before.includes(address)),
    same: (a, b) => a === b || (a !== undefined && b !== undefined && alike(a) === alike(b)),
  };
}
