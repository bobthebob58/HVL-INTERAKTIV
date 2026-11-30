/**
 * Tests that HVL's Nynorsk and Bokmål files cover every text an author or a learner meets that the H5P libraries
 * leave English (or, in Nynorsk, Bokmål) (D-168, D-169, D-170, «everything»): every field name, help text, list item
 * name, placeholder, dropdown choice and learners' default text of the ten types and of every piece an author can
 * add, every word of the editor widgets they load, and every text of the server library's licence and metadata
 * forms, its core words and the names of the types and pieces. A library update that brings a new text fails here
 * until the text has its Nynorsk and Bokmål.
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
import type { ServerTextLanguage } from '../../../src/learningDesign/content/h5pServerTextsYaml.js';
import { readInstalledLibraries } from '../../../src/learningDesign/content/installedLibraries.js';
import { describeWithRealPackages } from '../../support/realPackages.js';
import { reachableLibraries, textsAuthorsMeet, type AuthorText } from './h5pTextsReach.js';
import { widgetTextsAuthorsMeet } from './h5pWidgetTextsReach.js';

describeWithRealPackages(
  '[H5P-008] HVL’s Nynorsk and Bokmål cover what an author and a learner meet (D-168, D-170)',
  () => {
    const installed = readInstalledLibraries(undefined, true);
    const catalogue = installed.kind === 'installed' ? installed.catalogue : undefined;
    const LANGUAGES: readonly ServerTextLanguage[] = ['nn', 'nb'];

    it.each(LANGUAGES)(
      '[H5P-008] every field text, dropdown choice and learners’ default of the ten types and their pieces has an entry in %s',
      (language) => {
        // Arrange
        const overlay = loadLanguageOverlay();
        const covered = (text: AuthorText) =>
          (overlay.edits[text.library]?.[language] ?? []).some((edit) =>
            text.property === 'option'
              ? edit.kind === 'option' && `${edit.path}=${edit.value}` === text.path
              : edit.kind === 'field' && edit.property === text.property && edit.path === text.path,
          );
        // Act
        const texts = textsAuthorsMeet(catalogue!, language);
        const missing = texts
          .filter((text) => !covered(text))
          .map((text) => `${text.library} ${text.property} ${text.path}: ${text.en}`);
        // Assert
        expect(texts.length).toBeGreaterThan(language === 'nn' ? 1000 : 700);
        expect(missing).toEqual([]);
      },
    );

    it.each(LANGUAGES)(
      '[H5P-008] every word of the editor widgets the ten types load has an entry in %s',
      (language) => {
        // Arrange
        const overlay = loadLanguageOverlay();
        const folder = installed.folder;
        // Act
        const texts = widgetTextsAuthorsMeet(catalogue!, folder, language);
        const missing = texts
          .filter(
            (text) =>
              !(overlay.edits[text.library]?.[language] ?? []).some(
                (edit) => edit.kind === 'libraryString' && edit.key === text.path,
              ),
          )
          .map((text) => `${text.library} ${text.path}: ${text.en}`);
        // Assert
        expect(texts.length).toBeGreaterThan(language === 'nn' ? 150 : 100);
        expect(missing).toEqual([]);
      },
    );

    it.each(LANGUAGES)(
      '[H5P-008] every text of the server library’s forms and core words that its %s leaves English, and every name, has an entry',
      (language) => {
        // Arrange
        const texts = loadH5pServerTexts()[language] ?? {};
        const json = (namespace: string, code: string) => {
          const file = join(h5pTranslationsDirectory(), namespace, `${code}.json`);
          return JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
        };
        const missing: string[] = [];
        // Act: in nn every text (its files are Bokmål), in nb every text its own file leaves English or lacks
        for (const namespace of SERVER_TEXT_NAMESPACES) {
          const [english, own] = [json(namespace, 'en'), json(namespace, language)];
          for (const [key, text] of Object.entries(english)) {
            const needed = language === 'nn' || own[key] === undefined || own[key] === text;
            if (typeof text === 'string' && !/[<>]/.test(text) && needed && !texts[namespace]?.[key])
              missing.push(`${namespace}:${key}`);
          }
        }
        for (const library of reachableLibraries(catalogue!)) {
          const name = library.split(' ')[0] ?? '';
          if (!texts.titles?.[name]) missing.push(`titles:${name}`);
        }
        // Assert
        expect(missing).toEqual([]);
      },
    );
  },
);
