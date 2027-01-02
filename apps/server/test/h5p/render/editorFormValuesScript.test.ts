/**
 * Unit tests of how the editor page compares a field for formatted text (src/h5p/render/client/editorFormValues.js,
 * D-248), with a stand-in for H5P's editor: CKEditor writes stored HTML its own way as soon as the field is opened, which
 * is no change; what the person changes afterwards is, and so is a text that was changed before it was looked at. In
 * Chromium with the real CKEditor: ../editorUnsavedTexts.browser.int.test.ts.
 *
 * Spec: UD-006
 */
import { describe, expect, it } from 'vitest';
import { openForm, type TextField } from './unsavedForm.js';

const STORED = '<p>Kva?</p>\n';
const REWRITTEN = '<p>Kva?</p>';

/** A form whose question is opened in CKEditor after the person's first act. */
const openText = (stored = STORED) => {
  const form = openForm({ question: stored });
  const shown = { html: REWRITTEN, changed: false };
  const field: TextField = {
    value: stored,
    validate: () => {
      form.values.params = { question: shown.html };
      return (field.value = shown.html);
    },
  };
  const text = {
    /** CKEditor has opened the text; `as` is how it writes it. */
    open: (as = REWRITTEN) => {
      shown.html = as;
      field.ckeditor = { commands: { get: () => ({ isEnabled: shown.changed }) } };
      form.editor.iframeWindow.H5PEditor.Html.current = field;
    },
    change: (html: string) => Object.assign(shown, { html, changed: true }),
    /** The person takes back every change in the text. */
    undo: () => Object.assign(shown, { html: REWRITTEN, changed: false }),
    /** H5P reads the field, as it does at every reading of the form. */
    read: () => void field.validate(),
  };
  return { ...form, field, text };
};

describe('[UD-006] a formatted text that CKEditor writes anew', () => {
  it('[UD-006] does not count when the field is opened and left, but does once the person changes it', () => {
    // Arrange
    const { unsaved, person, text } = openText();
    person('click');
    text.open();
    // Act
    person('pointerdown');
    text.read();
    const opened = unsaved.isUnsaved();
    text.change('<p><strong>Kva?</strong></p>');
    text.read();
    // Assert
    expect([opened, unsaved.isUnsaved()]).toEqual([false, true]);
  });

  it('[UD-006] counts when the text was changed before anyone looked at it', () => {
    const { unsaved, person, text } = openText();
    person('click');
    text.open();
    text.change('<p>Kvifor?</p>');
    unsaved.isUnsaved();
    text.read();
    expect(unsaved.isUnsaved()).toBe(true);
  });

  it('[UD-006] follows a field whose CKEditor comes only after the person has gone on to the next', () => {
    // Arrange
    const { editor, unsaved, person, text, field } = openText();
    person('click');
    text.open();
    const { ckeditor } = field;
    delete field.ckeditor;
    person('click');
    // Act
    editor.iframeWindow.H5PEditor.Html.current = { validate: () => '' };
    field.ckeditor = ckeditor;
    person('click');
    text.read();
    // Assert
    expect(unsaved.isUnsaved()).toBe(false);
  });

  it('[UD-006] compares with what was sent in the same way, after a stored save', () => {
    // Arrange
    const { unsaved, person, text } = openText();
    unsaved.sent();
    unsaved.stored();
    // Act
    person('click');
    text.open();
    person('click');
    text.read();
    // Assert
    expect(unsaved.isUnsaved()).toBe(false);
  });

  it('[UD-006] counts a change that was undone and made again', () => {
    // Arrange
    const { unsaved, person, text } = openText();
    person('click');
    text.open();
    person('click');
    const made = (act: () => void) => {
      act();
      person('click');
      text.read();
      return unsaved.isUnsaved();
    };
    // Act
    const outcomes = [() => text.change('<p>Ny</p>'), text.undo, () => text.change('<p>Ny</p>')].map(made);
    // Assert
    expect(outcomes).toEqual([true, false, true]);
  });

  it('[UD-006] does not count a text without content that CKEditor empties', () => {
    // Arrange
    const { unsaved, person, text } = openText('<p></p>');
    person('click');
    text.open('');
    // Act
    person('click');
    text.read();
    // Assert
    expect(unsaved.isUnsaved()).toBe(false);
  });

  it('[UD-006] does not take the opening of a text for what the click changed while H5P builds the form', () => {
    // Arrange
    const { unsaved, person, text, fetching, timers } = openText();
    fetching(true);
    // Act
    person('click');
    text.open();
    timers();
    // Assert
    expect(unsaved.isUnsaved()).toBe(false);
  });

  it('[UD-006] does not count one stored text that CKEditor writes differently in two fields', () => {
    // Arrange
    const { values, editor, unsaved, person } = openForm({ question: 'Kva?', text: 'Kva?', tip: 'Kva?' });
    const fields = Object.entries({ question: '<p>Kva?</p>', text: '<div>Kva?</div>' });
    person('click');
    // Act
    for (const [name, html] of fields) {
      const ckeditor = { commands: { get: () => ({ isEnabled: false }) } };
      const field: TextField = { value: 'Kva?', ckeditor, validate: () => html };
      editor.iframeWindow.H5PEditor.Html.current = field;
      person('click');
      values.params = { ...values.params, [name]: html };
    }
    const opened = unsaved.isUnsaved();
    values.params = { ...values.params, tip: 'Kvifor?' };
    // Assert
    expect([opened, unsaved.isUnsaved()]).toEqual([false, true]);
  });
});
