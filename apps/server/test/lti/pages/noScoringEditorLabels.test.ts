/**
 * Tests that the picker's note for a «Forgreina scenario» (Branching Scenario) set up without scoring names the
 * editor's scoring option by the labels the editor shows in each language (D-115, D-210). The editor takes its nn and
 * nb labels from HVL's own text files in `content/h5p-tekstar/`, and its English labels from the library itself (the
 * `en` of each entry, which `npm run content:check` holds to the installed library). A note that names an old label
 * sends the teacher looking for a choice that is not there.
 *
 * Spec: LTI-012, LTI-013
 */
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { t } from '../../../src/i18n/translate.js';
import { REPOSITORY_ROOT } from '../../../src/learningDesign/content/contentProblem.js';
import { H5P_TEXTS_FILES } from '../../../src/learningDesign/content/h5pTextsContent.js';
import {
  libraryTextsSchema,
  type LibraryTextsFile,
} from '../../../src/learningDesign/content/h5pTextsYaml.js';
import { readYamlContentFile } from '../../../src/learningDesign/content/yamlContentFile.js';

const FIELD = 'branchingScenario.scoringOptionGroup.scoringOption';

/** The scoring field's label and its «no scoring» option, in the editor's language and in the library's English. */
function scoringLabels(language: 'nn' | 'nb'): Record<'nn' | 'nb' | 'en', { field: string; none: string }> {
  const file = join(REPOSITORY_ROOT, 'content', H5P_TEXTS_FILES[language]);
  const loaded = readYamlContentFile<LibraryTextsFile>(file, libraryTextsSchema(language));
  if (!loaded.ok) throw new Error(`${file} cannot be read`);
  // WHY: the Branching Scenario's own entries, not those of its editor widget or of another library.
  const [section] = Object.entries(loaded.value.libraries)
    .filter(([library]) => library.startsWith('H5P.BranchingScenario '))
    .map(([, entries]) => entries);
  const field = section?.labels?.[FIELD];
  const none = section?.options?.[`${FIELD}=no-score`];
  if (!field || !none) throw new Error(`${file} has no label for the scoring option`);
  const translated = { field: field[language] ?? '', none: none[language] ?? '' };
  return { nn: translated, nb: translated, en: { field: field.en, none: none.en } };
}

describe('[LTI-012] the note for a scenario without scoring names the editor’s labels', () => {
  it.each(['nn', 'nb'] as const)(
    '[LTI-012] in %s: the note names the translated editor’s labels',
    (language) => {
      // Act
      const labels = scoringLabels(language)[language];
      const note = t('deepLinkGrading.noScore.noScoring', {}, language);
      // Assert
      expect(labels.field).not.toBe('');
      expect(labels.none).not.toBe('');
      expect(note).toContain(`«${labels.none}» under «${labels.field}»`);
      expect(note).not.toMatch(/No scoring|Scoring options/);
    },
  );

  it('[LTI-012] in en: the note names the library’s own English labels', () => {
    const labels = scoringLabels('nn').en;
    expect(t('deepLinkGrading.noScore.noScoring', {}, 'en')).toContain(
      `“${labels.none}” under “${labels.field}”`,
    );
    expect(scoringLabels('nb').en).toEqual(labels);
  });
});
