/**
 * Unit tests for the notice about files that are gone (src/h5p/render/client/editorLostFiles.js) in a simulated
 * document (jsdom): where the keyboard focus goes when the notice is built afresh with fewer or more lines, and what
 * the button that leaves the form says about changes that are not saved. The notice in H5P's real editor:
 * ../editorLostFiles.browser.int.test.ts.
 *
 * Spec: H5P-006, UD-006, UD-013
 */
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { t } from '../../../src/i18n/translate.js';
import { runClientScripts } from './clientScripts.js';

interface LostFilesScript {
  hvliReportSaved(result: object, page: object): string;
}

const TEXTS = {
  saved: t('page.lostFiles.saved', {}, 'nn'),
  heading: t('page.lostFiles.heading', {}, 'nn'),
  body: t('page.lostFiles.body', {}, 'nn'),
  label: t('page.lostFiles.label', {}, 'nn'),
  goToField: t('page.editor.goToField', {}, 'nn'),
  goOn: t('page.lostFiles.goOn', {}, 'nn'),
  goOnFirst: t('page.lostFiles.goOnFirst', {}, 'nn'),
};
const lines = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ message: `Biletfil ${index + 1}`, path: `media${index}` }));

/** The page of a new activity, or of a stored one, whose saves are answered with a number of files that are gone. */
const page = (isNew: boolean) => {
  const { document } = new JSDOM('<button id="save">Lagre</button><div id="box"></div>').window;
  const window = { parent: { postMessage: () => undefined } };
  const globals = { document, window, location: { origin: 'https://x.test' } };
  const run = runClientScripts<LostFilesScript>(['editorSaveChoice.js', 'editorLostFiles.js'], globals);
  const box = document.querySelector('#box') as HTMLElement;
  const saveButton = document.querySelector('#save') as HTMLElement;
  const saved = (gone: number) => {
    const result = { contentId: 'c1', lostFiles: lines(gone) };
    run.hvliReportSaved(result, { box, texts: TEXTS, isNew, goToField: () => undefined, saveButton });
  };
  const buttons = () => Array.from(box.querySelectorAll('button'));
  /** The button in focus: its line, or its own text when it belongs to none. */
  const inFocus = () => {
    const at = document.activeElement;
    return at?.closest('li')?.querySelector('p')?.textContent?.replace('⚠ Manglar: ', '') ?? at?.textContent;
  };
  return { document, saved, buttons, inFocus };
};

describe('[UD-006] the focus when the notice about lost files is built afresh', () => {
  it.each([
    ['the last line goes', 2, 1, 1, 'Biletfil 1'],
    ['a line is added', 1, 2, 0, 'Biletfil 1'],
    ['a line before the last one goes', 3, 2, 1, 'Biletfil 2'],
    ['a line goes, from the way on', 2, 1, 2, TEXTS.goOn],
    ['a line is added, from the way on', 1, 2, 1, TEXTS.goOn],
    ['every file is there', 1, 0, 0, 'Lagre'],
    ['every file is there, from the way on', 1, 0, 1, 'Lagre'],
  ])('[UD-006] stays among the lines, or on the way on, when %s', (_when, before, after, at, expected) => {
    // Arrange
    const { saved, buttons, inFocus } = page(true);
    saved(before);
    buttons()[at]?.focus();
    // Act
    saved(after);
    // Assert
    expect(inFocus()).toBe(expected);
  });

  it('[UD-006] stays outside the notice when it was not in it', () => {
    const { document, saved, inFocus } = page(true);
    (document.querySelector('#save') as HTMLElement).focus();
    saved(2);
    expect(inFocus()).toBe('Lagre');
  });
});

describe('[H5P-006] the button that leaves the form of a new activity', () => {
  it('[H5P-006] [UD-013] is described by a text that later changes must be saved first', () => {
    const { document, saved, buttons } = page(true);
    saved(1);
    const wayOn = buttons().at(-1);
    const described = document.getElementById(wayOn?.getAttribute('aria-describedby') ?? '');
    expect([wayOn?.textContent, described?.textContent]).toEqual([
      TEXTS.goOn,
      'Har du endra noko etter at du lagra, må du lagre på nytt før du går vidare.',
    ]);
  });

  it('[H5P-006] is not there for an activity that was stored before', () => {
    const { document, saved, buttons } = page(false);
    saved(1);
    expect(buttons().map((button) => button.textContent)).toEqual([TEXTS.goToField]);
    expect(document.body.textContent).not.toContain(TEXTS.goOnFirst);
  });
});
