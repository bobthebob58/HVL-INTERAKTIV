/**
 * Tests that HVL's Nynorsk files cover every text an author meets in the editor that the H5P libraries leave English
 * or Bokmål (D-168, «everything»): every field name, help text, list item name, placeholder and dropdown choice of
 * the ten types and of every piece an author can add, every word of the editor widgets they load, and every text of
 * the server library's licence and metadata forms, its core words and the names of the types and pieces. A library
 * update that brings a new text fails here until the text has its Nynorsk.
 *
 * Spec: H5P-008
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { h5pTranslationsDirectory } from '../../../src/h5p/h5pTranslationResources.js';
import { loadH5pServerTexts } from '../../../src/learningDesign/content/h5pServerTextsContent.js';
import { SERVER_TEXT_NAMESPACES } from '../../../src/learningDesign/content/h5pServerTextsYaml.js';
import { loadLanguageOverlay } from '../../../src/learningDesign/content/h5pTextsContent.js';
import { readInstalledLibraries } from '../../../src/learningDesign/content/installedLibraries.js';
import { describeWithRealPackages } from '../../support/realPackages.js';
import {
  reachableLibraries,
  textsAuthorsMeet,
  widgetTextsAuthorsMeet,
  type AuthorText,
} from './h5pTextsReach.js';

describeWithRealPackages('[H5P-008] HVL’s Nynorsk covers what an author meets in the editor (D-168)', () => {
  const installed = readInstalledLibraries(undefined, true);
  const catalogue = installed.kind === 'installed' ? installed.catalogue : undefined;

  it('[H5P-008] every field text and dropdown choice of the ten types and their pieces has a Nynorsk entry', () => {
    // Arrange
    const overlay = loadLanguageOverlay();
    const covered = (text: AuthorText) =>
      (overlay.edits[text.library]?.nn ?? []).some((edit) =>
        text.property === 'option'
          ? edit.kind === 'option' && `${edit.path}=${edit.value}` === text.path
          : edit.kind === 'field' && edit.property === text.property && edit.path === text.path,
      );
    // Act
    const texts = textsAuthorsMeet(catalogue!);
    const missing = texts
      .filter((text) => !covered(text))
      .map((text) => `${text.library} ${text.property} ${text.path}: ${text.en}`);
    // Assert
    expect(texts.length).toBeGreaterThan(1000);
    expect(missing).toEqual([]);
  });

  it('[H5P-008] every word of the editor widgets the ten types load has a Nynorsk entry', () => {
    // Arrange
    const overlay = loadLanguageOverlay();
    const folder = installed.folder;
    // Act
    const texts = widgetTextsAuthorsMeet(catalogue!, folder);
    const missing = texts
      .filter(
        (text) =>
          !(overlay.edits[text.library]?.nn ?? []).some(
            (edit) => edit.kind === 'libraryString' && edit.key === text.path,
          ),
      )
      .map((text) => `${text.library} ${text.path}: ${text.en}`);
    // Assert
    expect(texts.length).toBeGreaterThan(150);
    expect(missing).toEqual([]);
  });

  it('[H5P-008] every text of the server library’s forms and core words, and every name, has a Nynorsk entry', () => {
    // Arrange
    const texts = loadH5pServerTexts();
    const missing: string[] = [];
    // Act
    for (const namespace of SERVER_TEXT_NAMESPACES) {
      const file = join(h5pTranslationsDirectory(), namespace, 'en.json');
      const english = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
      for (const [key, text] of Object.entries(english))
        if (typeof text === 'string' && !/[<>]/.test(text) && !texts[namespace]?.[key])
          missing.push(`${namespace}:${key}`);
    }
    for (const library of reachableLibraries(catalogue!)) {
      const name = library.split(' ')[0] ?? '';
      if (!texts.titles?.[name]) missing.push(`titles:${name}`);
    }
    // Assert
    expect(missing).toEqual([]);
  });
});
