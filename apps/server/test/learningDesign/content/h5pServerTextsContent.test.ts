/**
 * Tests for HVL's Nynorsk texts for the H5P server library (`content/h5p-tekstar/h5p-server-texts.nn.yaml`, D-168):
 * the licence and metadata forms, the player's and editor's core words and the libraries' names load by the server
 * library's own keys; a text that could carry markup, drops a placeholder, names a key the server library does not
 * have or no longer matches its English is refused with its line; `content:check` compares each name with the
 * installed library's title.
 *
 * Spec: H5P-008
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  describeH5pServerTextsContent,
  loadH5pServerTextsContent,
} from '../../../src/learningDesign/content/h5pServerTextsContent.js';
import type { InstalledLibraryCatalogue } from '../../../src/learningDesign/content/installedLibraries.js';

const VALID = `status: draft
copyright-semantics:
  title:
    en: 'Title'
    nn: 'Tittel'
metadata-semantics:
  license:
    en: 'License'
    nn: 'Lisens'
client:
  fullscreen:
    en: 'Fullscreen'
    nn: 'Fullskjerm'
titles:
  H5P.Column:
    en: 'Page'
    nn: 'Kolonne'
`;

/** A valid Bokmål file with one core word and one name. */
const VALID_NB = `status: draft
client:
  reuse:
    en: 'Reuse'
    nb: 'Gjenbruk'
titles:
  H5P.Column:
    en: 'Page'
    nb: 'Kolonne'
`;

const rootWith = (text: string | null, nb: string | null = null): string => {
  const root = mkdtempSync(join(tmpdir(), 'hvli-server-texts-'));
  mkdirSync(join(root, 'h5p-tekstar'));
  if (text !== null) writeFileSync(join(root, 'h5p-tekstar', 'h5p-server-texts.nn.yaml'), text);
  if (nb !== null) writeFileSync(join(root, 'h5p-tekstar', 'h5p-server-texts.nb.yaml'), nb);
  return root;
};

const catalogue = (title: string): InstalledLibraryCatalogue => ({
  versionsOf: (name) => (name === 'H5P.Column' ? [{ major: 1, minor: 22 }] : []),
  semanticsOf: () => undefined,
  titleOf: (library) => (library === 'H5P.Column 1.22' ? title : undefined),
});

const problemsOf = (text: string, installed?: InstalledLibraryCatalogue): string[] => {
  const loaded = loadH5pServerTextsContent({
    root: rootWith(text),
    phases: undefined,
    references: undefined,
    ...(installed
      ? { installedLibraries: { kind: 'installed', folder: '/libraries', catalogue: installed } }
      : {}),
  });
  return loaded.ok ? [] : loaded.problems.map((p) => `${p.line}: ${p.key}: ${p.message}`);
};

describe('[H5P-008] HVL’s texts for the H5P server library (D-168)', () => {
  it('[H5P-008] loads the four groups by the server library’s keys, per language, with each piece’s English title (D-204); no file is no texts (D-170)', () => {
    // Act
    const loaded = loadH5pServerTextsContent({
      root: rootWith(VALID, VALID_NB),
      phases: undefined,
      references: undefined,
    });
    const none = loadH5pServerTextsContent({
      root: rootWith(null),
      phases: undefined,
      references: undefined,
    });
    // Assert
    expect(loaded.ok && loaded.value.texts).toEqual({
      nn: {
        'copyright-semantics': { title: 'Tittel' },
        'metadata-semantics': { license: 'Lisens' },
        client: { fullscreen: 'Fullskjerm' },
        titles: { 'H5P.Column': 'Kolonne' },
      },
      nb: { client: { reuse: 'Gjenbruk' }, titles: { 'H5P.Column': 'Kolonne' } },
      englishTitles: { 'H5P.Column': 'Page' },
    });
    expect(loaded.ok && describeH5pServerTextsContent(loaded.value)).toBe(
      'H5P server texts: 4 in nn, 2 in nb (draft)',
    );
    expect(none.ok && none.value.texts).toEqual({});
    expect(none.ok && describeH5pServerTextsContent(none.value)).toBeUndefined();
  });

  it('[H5P-008] refuses a text that could carry markup or end an attribute, or drops a placeholder', () => {
    // Arrange
    const texts = ['<b>Tittel</b>', 'Tittel &amp;', 'Tit"tel', "Tit'tel", 'Tit`tel'];
    const placeholder = `status: draft\nclient:\n  currentStep:\n    en: 'Step :step of :total'\n    nn: 'Steg :step'\n`;
    // Act
    const problems = [
      ...texts.map((text) => problemsOf(VALID.replace("'Tittel'", `"${text.replaceAll('"', '\\"')}"`))),
      problemsOf(placeholder),
    ];
    // Assert
    for (const found of problems.slice(0, 5))
      expect(found).toEqual([
        '5: copyright-semantics.title.nn: must not hold < > & " \' or ` (write «» for quotation marks, ’ for an apostrophe and «og» for &)',
      ]);
    expect(problems[5]).toEqual([
      '5: client.currentStep.nn: must hold the placeholders of en, each as often (:step :total)',
    ]);
  });

  it('[H5P-008] refuses a key the server library lacks, an en that is not its English, and an unsafe key', () => {
    // Act
    const unknown = problemsOf(VALID.replace('  fullscreen:', '  fullScreenNow:'));
    const changed = problemsOf(VALID.replace("en: 'Fullscreen'", "en: 'Full screen'"));
    const unsafe = problemsOf(VALID.replace('  fullscreen:', '  constructor:'));
    const group = problemsOf(`${VALID}hub:\n  x:\n    en: 'X'\n    nn: 'X'\n`);
    // Assert
    expect(unknown).toEqual(['11: client.fullScreenNow: is not a text of the H5P server library']);
    expect(changed).toEqual([
      '12: client.fullscreen.en: is not the H5P server library’s English text: «Fullscreen»',
    ]);
    expect(unsafe).toEqual(['11: client.constructor: is not a text key of the H5P server library']);
    expect(group).toEqual([expect.stringMatching(/^18: hub: /)]);
  });

  it('[H5P-008] a name must be a library’s, and content:check compares it with the installed library’s title', () => {
    // Act
    const shape = problemsOf(VALID.replace('  H5P.Column:', '  Column:'));
    const matches = problemsOf(VALID, catalogue('Page'));
    const changed = problemsOf(VALID, catalogue('Column'));
    const missing = problemsOf(VALID.replace('H5P.Column', 'H5P.Columns'), catalogue('Page'));
    // Assert
    expect(shape).toEqual(['15: titles.Column: is not a library name (write H5P.Name, e.g. H5P.Column)']);
    expect(matches).toEqual([]);
    expect(changed).toEqual(['16: titles.H5P.Column.en: is not the installed library’s title: «Column»']);
    expect(missing).toEqual(['15: titles.H5P.Columns: is not an installed library']);
  });
});
