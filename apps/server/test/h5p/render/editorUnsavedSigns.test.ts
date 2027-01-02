/**
 * Unit tests of the two signs by which a change counts as the person's although H5P carries it out later than the click,
 * while H5P still fetches content types for the form (D-248): a file address that ends in `#tmp`, which only an upload
 * gives, and values that differ between the press of the pointer and its release. An upload that was saved does not count
 * again, though the open form keeps its address; nor does what H5P writes about a piece in its metadata between the press
 * and the release. In Chromium: ../editorUnsavedWhileBuilding.browser.int.test.ts.
 *
 * Spec: UD-006
 */
import { describe, expect, it } from 'vitest';
import { openForm } from './unsavedForm.js';

/** The values with pictures at these addresses. */
const pictures = (...paths: string[]) => ({
  question: 'Kva?',
  pictures: paths.map((path) => ({ path, mime: 'image/png' })),
});
/** A form that H5P still builds, in which the person has clicked once. */
const unfinished = (params?: object) => {
  const form = openForm(params);
  form.fetching(true);
  form.person('click');
  form.timers();
  const complete = () => {
    form.fetching(false);
    [1, 2, 3].forEach(form.timers);
  };
  return { ...form, complete };
};

describe('[UD-006] an upload while H5P still builds the form', () => {
  it('[UD-006] counts as soon as the form holds it, and still when the form is complete', () => {
    // Arrange
    const { values, unsaved, complete } = unfinished();
    // Act
    values.params = pictures('images/ny.png#tmp');
    const meanwhile = unsaved.isUnsaved();
    complete();
    // Assert
    expect([meanwhile, unsaved.isUnsaved()]).toEqual([true, true]);
  });

  it('[UD-006] does not count a stored file that H5P fills in, or a text that only looks like an address', () => {
    // Arrange
    const { values, unsaved, complete } = unfinished();
    // Act
    values.params = { ...pictures('images/lagra.png'), text: '"path":"x#tmp"', title: 'x#tmp' };
    const meanwhile = unsaved.isUnsaved();
    complete();
    // Assert
    expect([meanwhile, unsaved.isUnsaved()]).toEqual([false, false]);
  });

  it('[UD-006] does not count again after the save that stored it; the next upload does', () => {
    // Arrange
    const { values, unsaved, complete, timers } = unfinished();
    values.params = pictures('images/ny.png#tmp');
    // Act
    unsaved.sent();
    timers();
    const running = unsaved.isUnsaved();
    unsaved.stored();
    const stored = unsaved.isUnsaved();
    values.params = pictures('images/ny.png#tmp', 'images/neste.png#tmp');
    const next = unsaved.isUnsaved();
    values.params = pictures('images/ny.png#tmp');
    complete();
    // Assert
    expect([running, stored, next, unsaved.isUnsaved()]).toEqual([true, false, true, false]);
  });

  it('[UD-006] is no unsaved work after the save when the form became complete while the save ran', () => {
    // Arrange
    const { values, unsaved, complete } = unfinished();
    values.params = pictures('images/ny.png#tmp');
    // Act
    unsaved.sent();
    complete();
    unsaved.stored();
    complete();
    // Assert
    expect(unsaved.isUnsaved()).toBe(false);
  });

  it('[UD-006] stays unsaved when it came while the save ran', () => {
    // Arrange
    const { values, unsaved, complete } = unfinished();
    // Act
    unsaved.sent();
    values.params = pictures('images/ny.png#tmp');
    unsaved.stored();
    complete();
    // Assert
    expect(unsaved.isUnsaved()).toBe(true);
  });

  it('[UD-006] counts a saved upload that is pasted once more by a click', () => {
    // Arrange
    const { values, unsaved, person, timers, complete } = unfinished(pictures('images/ny.png#tmp'));
    // Act
    person('click');
    values.params = pictures('images/ny.png#tmp', 'images/ny.png#tmp');
    timers();
    complete();
    // Assert
    expect(unsaved.isUnsaved()).toBe(true);
  });
});

describe('[UD-006] a drag while H5P still builds the form', () => {
  const [before, moved] = [{ rows: ['a', 'b'] }, { rows: ['b', 'a'] }];

  it.each([
    ['while the pointer moves', true],
    ['when the pointer is let go', false],
  ])('[UD-006] counts a row that H5P moves %s', (_when, onTheWay) => {
    // Arrange
    const { values, unsaved, person, timers, complete } = unfinished(before);
    // Act
    person('pointerdown');
    timers();
    if (onTheWay) values.params = moved;
    person('pointerup');
    values.params = moved;
    timers();
    complete();
    // Assert
    expect(unsaved.isUnsaved()).toBe(true);
  });

  it('[UD-006] counts it also when the form becomes complete during the drag', () => {
    // Arrange
    const { values, unsaved, person, timers, complete } = unfinished(before);
    // Act
    person('pointerdown');
    timers();
    values.params = moved;
    complete();
    person('pointerup');
    timers();
    // Assert
    expect(unsaved.isUnsaved()).toBe(true);
  });

  it('[UD-006] does not count a click that changes nothing, nor what H5P fills in before the next one', () => {
    // Arrange
    const { values, unsaved, person, timers, complete } = unfinished(before);
    const click = () => ['pointerdown', 'pointerup', 'click'].forEach((name) => person(name));
    // Act
    click();
    timers();
    values.params = { ...before, rows: ['a', 'b', 'fylt ut av H5P'] };
    // A release without a press in the form is no drag.
    person('pointerup');
    click();
    timers();
    complete();
    // Assert
    expect(unsaved.isUnsaved()).toBe(false);
  });

  const aboutPiece = { contentType: 'Text', title: 'Om Noreg', license: 'U' };
  it.each([
    ['the content type’s name in the editor’s language', { contentType: 'Tekst' }, false],
    ['an extra title like the title', { extraTitle: 'Om Noreg' }, false],
    ['an extra title that differs from the title', { extraTitle: 'Om Sverige' }, true],
    ['another title', { title: 'Om Sverige', extraTitle: 'Om Sverige' }, true],
  ])('[UD-006] between press and release, %s: counted only when it is work', (_what, filledIn, counts) => {
    // Arrange
    const piece = (metadata: object) => ({ content: [{ library: 'H5P.AdvancedText 1.1', metadata }] });
    const { values, unsaved, person, timers, complete } = unfinished(piece(aboutPiece));
    // Act
    person('pointerdown');
    timers();
    values.params = piece({ ...aboutPiece, ...filledIn });
    complete();
    person('pointerup');
    timers();
    // Assert
    expect(unsaved.isUnsaved()).toBe(counts);
  });

  it('[UD-006] does not take an event that a script sends for the release', () => {
    // Arrange
    const { values, unsaved, person, timers } = unfinished(before);
    // Act
    person('pointerdown');
    timers();
    values.params = { rows: ['a', 'b', 'fylt ut av H5P'] };
    person('pointerup', false);
    timers();
    // Assert
    expect(unsaved.isUnsaved()).toBe(false);
  });
});
