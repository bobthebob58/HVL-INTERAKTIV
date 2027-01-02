/**
 * Unit tests of the rule for unsaved work while H5P still fetches content types for the form (D-248): what H5P fills in
 * after the person's first act does not count, what the person's click changes at once and what is pasted do, and the
 * same holds for a save that was sent meanwhile. The waiting ends also when a content type never comes: every later
 * change then counts. In Chromium: ../editorUnsavedTypes.browser.int.test.ts, with answers that come late.
 *
 * Spec: UD-006
 */
import { describe, expect, it } from 'vitest';
import { openForm } from './unsavedForm.js';

describe('[UD-006] unsaved work while H5P still builds the form', () => {
  it('[UD-006] does not count what H5P fills in after the first act, until the form is complete', () => {
    // Arrange
    const { values, unsaved, person, fetching, timers } = openForm();
    fetching(true);
    person('click');
    timers();
    // Act
    values.params = { question: 'Kva?', media: { type: 'x' } };
    const meanwhile = unsaved.isUnsaved();
    fetching(false);
    [1, 2, 3].forEach(timers);
    const complete = unsaved.isUnsaved();
    values.params = { question: 'Kva?' };
    // Assert
    expect([meanwhile, complete, unsaved.isUnsaved()]).toEqual([false, false, true]);
  });

  it('[UD-006] follows until two readings in a row are the same', () => {
    // Arrange
    const { values, unsaved, person, fetching, timers } = openForm();
    fetching(true);
    person('click');
    timers();
    fetching(false);
    // Act
    timers();
    values.params = { question: 'Kva?', media: { type: 'x' } };
    [1, 2].forEach(timers);
    // Assert
    expect(unsaved.isUnsaved()).toBe(false);
  });

  it('[UD-006] counts what a click changes at once, and keeps counting it', () => {
    // Arrange
    const { values, unsaved, person, fetching, timers } = openForm({ rows: ['a'] });
    fetching(true);
    // Act
    person('click');
    values.params = { rows: ['a', {}] };
    timers();
    fetching(false);
    [1, 2, 3].forEach(timers);
    // Assert
    expect(unsaved.isUnsaved()).toBe(true);
  });

  it('[UD-006] follows H5P in the same way after a save that was sent meanwhile', () => {
    // Arrange
    const { values, unsaved, fetching, timers } = openForm();
    fetching(true);
    unsaved.sent();
    fetching(false);
    // Act
    values.params = { question: 'Kva?', media: { type: 'x' } };
    unsaved.stored();
    [1, 2, 3].forEach(timers);
    // Assert
    expect(unsaved.isUnsaved()).toBe(false);
  });

  it('[UD-006] counts every change when the request for a content type has failed', () => {
    // Arrange
    const { values, unsaved, person, fetching, fetchFailed, timers } = openForm();
    fetching(true);
    person('click');
    fetchFailed();
    [1, 2, 3].forEach(timers);
    // Act
    values.params = { question: 'Kva?', background: 'images/ny.png' };
    // Assert
    expect(unsaved.isUnsaved()).toBe(true);
  });

  it('[UD-006] counts a piece that arrives when its refused request is sent again, after a save without it', () => {
    // Arrange
    const { values, unsaved, person, fetching, fetchFailed, timers } = openForm();
    fetching(true);
    person('click');
    fetchFailed();
    [1, 2, 3].forEach(timers);
    unsaved.sent();
    unsaved.stored();
    const afterSave = unsaved.isUnsaved();
    // Act
    fetching(true);
    values.params = { question: 'Kva?', piece: { library: 'H5P.Image 1.1' } };
    fetching(false);
    [1, 2, 3].forEach(timers);
    // Assert
    expect([afterSave, unsaved.isUnsaved()]).toEqual([false, true]);
  });

  it('[UD-006] counts every change once nothing has arrived for ten seconds', () => {
    // Arrange: the scripts of the content type never come
    const { values, editor, unsaved, person, scriptsAwaited, timers, later } = openForm();
    scriptsAwaited();
    person('click');
    const afterChange = (question: string) => {
      [1, 2, 3].forEach(timers);
      values.params = { question };
      return unsaved.isUnsaved();
    };
    // Act
    later(9_000);
    editor.iframeWindow.H5PIntegration.loadedJs.push('image.js');
    const oneMoreCame = afterChange('Fylt ut av H5P');
    later(9_000);
    const stillWaiting = afterChange('Også av H5P');
    later(2_000);
    const stoodStill = afterChange('Endra av forfattaren');
    // Assert
    expect([oneMoreCame, stillWaiting, stoodStill]).toEqual([false, false, true]);
  });

  it('[UD-006] the ten seconds run from when the form was ready, not from the first act', () => {
    // Arrange
    const { values, unsaved, person, scriptsAwaited, timers, later } = openForm();
    scriptsAwaited();
    unsaved.watch();
    later(11_000);
    // Act
    person('click');
    [1, 2, 3].forEach(timers);
    values.params = { question: 'Endra' };
    // Assert
    expect(unsaved.isUnsaved()).toBe(true);
  });

  it('[UD-006] stops waiting also when the form itself never comes', () => {
    // Arrange: the author chose another content type, whose request hangs
    const { editor, unsaved, person, fetching, timers, later } = openForm();
    fetching(true);
    person('click');
    timers();
    // Act
    editor.selector.form = undefined;
    timers();
    later(11_000);
    [1, 2].forEach(timers);
    // Assert
    expect(unsaved.isUnsaved()).toBe(true);
  });

  it.each(['paste', 'cut', 'drop'])('[UD-006] counts a %s at once', (name) => {
    const { unsaved, person, fetching } = openForm();
    fetching(true);
    person('click');
    person(name);
    expect(unsaved.isUnsaved()).toBe(true);
  });
});
