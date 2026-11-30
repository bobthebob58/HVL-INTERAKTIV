/**
 * Tests for the library-texts groups beyond defaults and labels (D-168): a field's help text (`descriptions`), a
 * list's item name (`entities`), a field's placeholder (`placeholders`) and a dropdown's choices (`options`) load
 * into overlay edits; each is checked against that property or option of the installed library; and a text that
 * drops a placeholder of its English is refused.
 *
 * Spec: H5P-008
 */
import { describe, expect, it } from 'vitest';
import type { ISemanticsEntry } from '@lumieducation/h5p-server/build/src/types.js';
import { loadH5pTextsContent } from '../../../src/learningDesign/content/h5pTextsContent.js';
import type { InstalledLibraryCatalogue } from '../../../src/learningDesign/content/installedLibraries.js';
import { FIXTURE_EN, FIXTURE_SEMANTICS } from '../../h5p/languageOverlay/overlayFixtures.js';
import { h5pTextsRoot, VALID_NN } from './h5pTextsFixture.js';

/** The three new groups for H5P.Fixture 1.0, after its library strings (lines 16 to 27). */
const GROUPS = `    descriptions:
      UI:
        en: "Texts on the buttons."
        nn: "Tekstane på knappane."
    entities:
      steps:
        en: "step"
        nn: "steg"
    placeholders:
      question:
        en: "Write the question"
        nn: "Skriv spørsmålet"
`;

const catalogue: InstalledLibraryCatalogue = {
  versionsOf: (name) => (name === 'H5P.Fixture' ? [{ major: 1, minor: 0 }] : []),
  semanticsOf: (library) =>
    library === 'H5P.Fixture 1.0' ? (FIXTURE_SEMANTICS as ISemanticsEntry[]) : undefined,
  languageFileOf: (library, code) =>
    library === 'H5P.Fixture 1.0' && code === '.en' ? FIXTURE_EN : undefined,
};

const problemsWith = (nn: string, installed?: InstalledLibraryCatalogue) => {
  const loaded = loadH5pTextsContent({
    root: h5pTextsRoot({ nn }),
    phases: undefined,
    references: undefined,
    ...(installed
      ? { installedLibraries: { kind: 'installed', folder: '/libraries', catalogue: installed } }
      : {}),
  });
  return loaded.ok
    ? []
    : loaded.problems.map((p) => `${p.file.split('/').pop()}:${p.line}: ${p.key}: ${p.message}`);
};

describe('[H5P-008] help texts, item names and placeholders in the library texts (D-168)', () => {
  it('[H5P-008] the three groups load as overlay edits of the description, entity and placeholder', () => {
    // Act
    const loaded = loadH5pTextsContent({
      root: h5pTextsRoot({ nn: VALID_NN + GROUPS }),
      phases: undefined,
      references: undefined,
    });
    // Assert
    const edits = loaded.ok ? loaded.value.overlay.edits['H5P.Fixture 1.0']?.nn : undefined;
    const field = (property: string, path: string, text: string, english: string) =>
      ({ kind: 'field', property, path, text, english }) as const;
    expect(edits).toContainEqual(
      field('description', 'UI', 'Tekstane på knappane.', 'Texts on the buttons.'),
    );
    expect(edits).toContainEqual(field('entity', 'steps', 'steg', 'step'));
    expect(edits).toContainEqual(field('placeholder', 'question', 'Skriv spørsmålet', 'Write the question'));
    expect(loaded.ok && loaded.value.summary?.nn).toBe(6);
  });

  it('[H5P-008] each group is checked against that property of the installed library', () => {
    // Arrange
    const changed = (VALID_NN + GROUPS).replace('en: "step"', 'en: "stage"');
    const noEntity = `${VALID_NN}    entities:\n      question:\n        en: "question"\n        nn: "spørsmål"\n`;
    // Act
    const passes = problemsWith(VALID_NN + GROUPS, catalogue);
    const problems = [...problemsWith(changed, catalogue), ...problemsWith(noEntity, catalogue)];
    // Assert
    expect(passes).toEqual([]);
    expect(problems).toEqual([
      'library-texts.nn.yaml:22: libraries.H5P.Fixture 1.0.entities.steps.en: is not the library\'s English text any more, which is now "step"; update en and check the translation',
      'library-texts.nn.yaml:17: libraries.H5P.Fixture 1.0.entities.question: this field of H5P.Fixture 1.0 has no entity text to translate',
    ]);
  });

  it('[H5P-008] a dropdown choice is named by its field and value, and checked against that option', () => {
    // Arrange
    const options = `${VALID_NN}    options:\n      mode=hard:\n        en: "Hard"\n        nn: "Vanskeleg"\n`;
    // Act
    const loaded = loadH5pTextsContent({
      root: h5pTextsRoot({ nn: options }),
      phases: undefined,
      references: undefined,
    });
    const passes = problemsWith(options, catalogue);
    const problems = [
      ...problemsWith(options.replace('mode=hard', 'mode=medium'), catalogue),
      ...problemsWith(options.replace('en: "Hard"', 'en: "Difficult"'), catalogue),
      ...problemsWith(options.replace('mode=hard', 'mode hard')),
    ];
    // Assert
    const edits = loaded.ok ? loaded.value.overlay.edits['H5P.Fixture 1.0']?.nn : undefined;
    expect(edits).toContainEqual({
      kind: 'option',
      path: 'mode',
      value: 'hard',
      text: 'Vanskeleg',
      english: 'Hard',
    });
    expect(passes).toEqual([]);
    expect(problems).toEqual([
      'library-texts.nn.yaml:17: libraries.H5P.Fixture 1.0.options.mode=medium: this field of H5P.Fixture 1.0 has no option medium',
      'library-texts.nn.yaml:18: libraries.H5P.Fixture 1.0.options.mode=hard.en: is not the library\'s English text any more, which is now "Hard"; update en and check the translation',
      'library-texts.nn.yaml:17: libraries.H5P.Fixture 1.0.options.mode hard: is not a dropdown choice (the field path, = and the value, e.g. behaviour.mode=auto)',
    ]);
  });

  it('[H5P-008] refuses a text that drops or adds a placeholder of its English, in every group', () => {
    // Arrange
    const dropped = `${VALID_NN}    descriptions:\n      UI:\n        en: "@score of @total points"\n        nn: "@score poeng"\n`;
    const added = VALID_NN.replace('nn: "Send inn"', 'nn: "Send inn :num"');
    // Act
    const problems = [...problemsWith(dropped), ...problemsWith(added)];
    // Assert
    expect(problems).toEqual([
      'library-texts.nn.yaml:19: libraries.H5P.Fixture 1.0.descriptions.UI.nn: must hold the placeholders of en, each as often (@score @total)',
      'library-texts.nn.yaml:7: libraries.H5P.Fixture 1.0.defaults.UI.submit.nn: must hold the placeholders of en, each as often (none)',
    ]);
  });

  it('[H5P-008] a library string holds as many line breaks as its English, and keeps its placeholders (D-171)', () => {
    // Arrange: a textual editor's example, whose «:» line marker is no placeholder, a one-line string given two lines,
    // and a two-line string that drops its placeholder or its line break
    const example = VALID_NN.replace(
      '      paste:\n        en: "Paste"\n        nn: "Lim inn"\n',
      '      example:\n        en: |-\n          :Scandinavian city\n          *Oslo\n        nn: |-\n          :Skandinavisk by\n          *Oslo\n',
    );
    const twoLines = (nn: string) =>
      VALID_NN.replace('en: "Paste"', 'en: "Score: @score\\nPaste"').replace('nn: "Lim inn"', `nn: "${nn}"`);
    // Act
    const loaded = loadH5pTextsContent({
      root: h5pTextsRoot({ nn: example }),
      phases: undefined,
      references: undefined,
    });
    const problems = [
      ...problemsWith(VALID_NN.replace('nn: "Lim inn"', 'nn: "Lim\\ninn"')),
      ...problemsWith(twoLines('Poeng\\nLim inn')),
      ...problemsWith(twoLines('Poeng: @score, lim inn')),
    ];
    // Assert
    const at = 'library-texts.nn.yaml:15: libraries.H5P.Fixture 1.0.libraryStrings.paste.nn:';
    expect(loaded.ok).toBe(true);
    expect(problems).toEqual([
      `${at} must hold as many line breaks as its en (0)`,
      `${at} must hold the placeholders of en, each as often (@score)`,
      `${at} must hold as many line breaks as its en (1)`,
    ]);
  });
});
