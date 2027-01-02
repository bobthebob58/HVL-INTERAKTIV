/**
 * Unit tests of the rule for unsaved work in the editor page (src/h5p/render/client/editorUnsaved.js, D-248), with a
 * stand-in for H5P's editor: what H5P fills in before the person's first act does not count, nor do empty values it adds
 * later; typing and changed values do, until a save is stored. Field errors shown before the form is read stay as they
 * were. The browser's own question: ../editorUnsaved.browser.int.test.ts. While H5P still builds the
 * form: ./editorUnsavedSlowly.test.ts.
 *
 * Spec: UD-006, H5P-006
 */
import { describe, expect, it } from 'vitest';
import { openForm } from './unsavedForm.js';

describe('[UD-006] the rule for unsaved work in the editor', () => {
  it('[UD-006] does not count what H5P fills in before the person’s first act, and has no handler until then', () => {
    // Arrange
    const { values, unsaved, person, inPage } = openForm();
    // Act
    values.params = { question: 'Kva?', media: { type: 'x' } };
    const handlers = inPage.size;
    person('pointerdown');
    // Assert
    expect([handlers, inPage.size, unsaved.isUnsaved()]).toEqual([0, 1, false]);
  });

  it.each(['pointerdown', 'keydown', 'click'])('[UD-006] counts a change after the first %s', (name) => {
    const { values, unsaved, person } = openForm();
    person(name);
    values.params = { question: 'Kvifor?' };
    expect(unsaved.isUnsaved()).toBe(true);
  });

  it('[UD-006] does not count the empty values H5P adds to an opened piece, but a cleared text and a new row', () => {
    // Arrange
    const { values, unsaved, person } = openForm({ question: 'Kva?', rows: ['a'] });
    person('click');
    const after = (params: object) => {
      values.params = params;
      return unsaved.isUnsaved();
    };
    // Act
    const filled = after({
      question: 'Kva?',
      rows: ['a'],
      feedback: { title: '', image: {}, list: [] },
      x: null,
    });
    // Assert
    expect(filled).toBe(false);
    expect([after({ question: '', rows: ['a'] }), after({ question: 'Kva?', rows: ['a', {}] })]).toEqual([
      true,
      true,
    ]);
    expect([
      after({ question: 'Kva?', rows: ['a'], on: false }),
      after({ question: 'Kva?', rows: ['a'] }),
    ]).toEqual([true, false]);
  });

  it.each(['beforeinput', 'input'])(
    '[UD-006] counts typing that is not among H5P’s values yet (%s)',
    (name) => {
      // Arrange
      const { unsaved, person, inPage } = openForm();
      // Act
      person(name, false);
      const fromScript = [unsaved.isUnsaved(), inPage.size];
      person(name);
      // Assert
      expect([fromScript, unsaved.isUnsaved(), inPage.size]).toEqual([[false, 0], true, 1]);
    },
  );

  it('[UD-006] the picture is from the first act of a person, not of a script, and stays at the next', () => {
    // Arrange
    const { values, unsaved, person } = openForm();
    // Act
    person('click', false);
    values.params = { question: 'Fylt ut av H5P' };
    person('click');
    const byH5p = unsaved.isUnsaved();
    values.params = { question: 'Endra av forfattaren' };
    person('click');
    // Assert
    expect([byH5p, unsaved.isUnsaved()]).toEqual([false, true]);
  });

  it('[UD-006] a save counts only once it is stored, and not for what came after it was sent', () => {
    // Arrange
    const { values, unsaved, person } = openForm();
    person('keydown');
    person('input');
    values.params = { question: 'Sendt' };
    // Act
    unsaved.sent();
    const running = unsaved.isUnsaved();
    unsaved.stored();
    const stored = unsaved.isUnsaved();
    unsaved.sent();
    values.params = { question: 'Etterpå' };
    unsaved.stored();
    const changedMeanwhile = unsaved.isUnsaved();
    unsaved.sent();
    person('input');
    unsaved.stored();
    // Assert
    expect([running, stored, changedMeanwhile, unsaved.isUnsaved()]).toEqual([true, false, true, true]);
  });

  it('[UD-006] asks also when the person’s first act comes after a stored save', () => {
    // Arrange
    const { values, unsaved, person, inPage } = openForm();
    unsaved.sent();
    unsaved.stored();
    // Act
    person('click');
    values.params = { question: 'Endra' };
    const event = {
      prevented: false,
      returnValue: false,
      preventDefault: () => void (event.prevented = true),
    };
    inPage.get('beforeunload')?.(event);
    // Assert
    expect([event.prevented, event.returnValue]).toEqual([true, true]);
  });

  it('[UD-006] counts a form that is being exchanged for another content type’s', () => {
    const { editor, unsaved, person } = openForm();
    person('click');
    editor.selector.form = undefined;
    expect(unsaved.isUnsaved()).toBe(true);
  });

  it('[UD-003] leaves the errors on screen as they were before the form was read', () => {
    // Arrange
    const { document, person } = openForm();
    // Act
    person('pointerdown');
    // Assert
    expect(document.querySelector('#shown')?.innerHTML).toBe('Feil');
    expect(document.querySelector('#empty')?.innerHTML).toBe('');
    expect([...document.querySelectorAll('input')].map((field) => field.className)).toEqual(['error', '']);
  });
});
