/**
 * Tests that the picker's notes and the help page name an Interactive Video's submit screen as H5P's editor names it on
 * the button that adds one, in each language (D-241): in nn by HVL's own text file in `content/h5p-tekstar/`, in nb by
 * the library's own language file, and in en by the library's own text. The notes and the help page's text about a
 * Course Presentation name the setting that hides its summary slide as the editor names it, by the same files. A
 * teacher who reads another name looks for a button or a setting that is not there.
 *
 * Spec: LTI-012, PROD-018, UD-013
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { LOCALES, t, type Locale } from '../../../src/i18n/translate.js';
import { REPOSITORY_ROOT } from '../../../src/learningDesign/content/contentProblem.js';
import { H5P_TEXTS_FILES } from '../../../src/learningDesign/content/h5pTextsContent.js';
import {
  libraryTextsSchema,
  type LibraryTextsFile,
} from '../../../src/learningDesign/content/h5pTextsYaml.js';
import { PINNED_LIBRARIES_DIR } from '../../../src/learningDesign/content/installedLibraries.js';
import { readYamlContentFile } from '../../../src/learningDesign/content/yamlContentFile.js';
import { describeWithRealPackages } from '../../support/realPackages.js';

const EDITOR = 'H5PEditor.InteractiveVideo';
const BUTTON = 'addEndscreen';
/** «Add submit screen at @timecode» without its first word and its time, per language. */
const NAME_IN_BUTTON: Record<Locale, RegExp> = {
  nn: /^Legg til (.+) ved @timecode$/,
  nb: /^Legg til (.+) ved @timecode$/,
  en: /^Add (.+) at @timecode$/,
};

/** The library whose files the editor reads, e.g. `H5PEditor.InteractiveVideo 1.26`, and its text in HVL's file. */
function ownText(language: 'nn' | 'nb') {
  const file = join(REPOSITORY_ROOT, 'content', H5P_TEXTS_FILES[language]);
  const loaded = readYamlContentFile<LibraryTextsFile>(file, libraryTextsSchema(language));
  if (!loaded.ok) throw new Error(`${file} cannot be read`);
  const found = Object.entries(loaded.value.libraries).find(([library]) => library.startsWith(`${EDITOR} `));
  if (!found) throw new Error(`${file} has no texts for ${EDITOR}`);
  return { library: found[0], text: found[1].libraryStrings?.[BUTTON]?.[language] };
}

/** The button's text as the editor shows it: HVL's where there is one, else the library's own. */
function buttonText(locale: Locale): string {
  const own = ownText(locale === 'en' ? 'nn' : locale);
  if (locale !== 'en' && own.text) return own.text;
  const file = join(PINNED_LIBRARIES_DIR, own.library.replace(' ', '-'), 'language', `${locale}.json`);
  const texts = JSON.parse(readFileSync(file, 'utf8')) as { libraryStrings: Record<string, string> };
  return texts.libraryStrings[BUTTON] ?? '';
}

const helpText = (locale: Locale, key: string): string => {
  const file = join(REPOSITORY_ROOT, 'apps/web/src/i18n/locales', `${locale}.json`);
  return (JSON.parse(readFileSync(file, 'utf8')) as { help: Record<string, string> }).help[key] ?? '';
};

const PRESENTATION = 'H5P.CoursePresentation 1.28';
interface Field {
  readonly name?: string;
  readonly label: string;
  readonly fields?: readonly Field[];
}

/** The label of «Skjul samandrag» as the editor shows it: HVL's where there is one, else the library's own. */
function hideSummaryLabel(locale: Locale): string {
  if (locale !== 'en') {
    const file = join(REPOSITORY_ROOT, 'content', H5P_TEXTS_FILES[locale]);
    const loaded = readYamlContentFile<LibraryTextsFile>(file, libraryTextsSchema(locale));
    if (!loaded.ok) throw new Error(`${file} cannot be read`);
    const own = loaded.value.libraries[PRESENTATION]?.labels?.['override.hideSummarySlide']?.[locale];
    if (own) return own;
  }
  const read = (file: string) =>
    JSON.parse(
      readFileSync(join(PINNED_LIBRARIES_DIR, PRESENTATION.replace(' ', '-'), file), 'utf8'),
    ) as unknown;
  const semantics = read('semantics.json') as Field[];
  // WHY: a language file lists its labels in the order of the semantics, without the fields' names.
  const group = semantics.findIndex(({ name }) => name === 'override');
  const field = semantics[group]?.fields?.findIndex(({ name }) => name === 'hideSummarySlide') ?? -1;
  const shown =
    locale === 'en' ? semantics : (read(`language/${locale}.json`) as { semantics: Field[] }).semantics;
  return shown[group]?.fields?.[field]?.label ?? '';
}

describeWithRealPackages(
  '[LTI-012] the name of the setting that hides a presentation’s summary slide',
  () => {
    it.each(LOCALES)(
      '[LTI-012] in %s the notes and the help page quote the label in the editor',
      (locale) => {
        // Arrange
        const label = hideSummaryLabel(locale);
        const quoted = locale === 'en' ? `“${label}”` : `«${label}»`;
        // Act
        const texts = [
          t('deepLinkGrading.noScore.summaryHidden', {}, locale),
          t('deepLinkGrading.noScore.noScoredTask', {}, locale),
          helpText(locale, 'canvasAssignmentColumn'),
        ];
        // Assert
        expect(label).not.toBe('');
        expect(texts.filter((text) => !text.includes(quoted))).toEqual([]);
      },
    );
  },
);

describeWithRealPackages('[LTI-012] the name of a video’s submit screen', () => {
  it.each(LOCALES)('[LTI-012][PROD-018] in %s each text uses the word on the editor’s button', (locale) => {
    // Arrange
    const name = NAME_IN_BUTTON[locale].exec(buttonText(locale))?.[1];
    // Act
    const texts = [
      t('deepLinkGrading.noScore.noSubmitScreen', {}, locale),
      t('deepLinkGrading.noScore.noScoredTask', {}, locale),
      helpText(locale, 'canvasAssignmentNote'),
      helpText(locale, 'canvasAssignmentColumn'),
    ];
    // Assert
    expect(name).toBeTruthy();
    expect(texts.filter((text) => !text.includes(name ?? ''))).toEqual([]);
    expect(texts.join(' ')).not.toMatch(/innsendingss|svarside/i);
  });
});
