/**
 * Tests that the help page (apps/web) names what the server shows by the texts the server shows it with (D-198):
 * the «Last opp» (Upload) tab of H5P's editor, the editor page's save button, the Canvas picker's button and its
 * «Lag ny aktivitet» (Create new activity) box (D-201), and the piece a «Kolonne» (Column) offers (D-204).
 * A help text that names a button by an old name sends the reader looking for something that is not there.
 * The button a teacher downloads a file with stands on another H5P site, so it is named as the pinned server
 * library's translations name H5P's button. A type the editor's list names otherwise than the web app is named that
 * way too, a size limit is the server's own, and a version is written as a refusal writes it.
 *
 * Spec: PROD-018
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { AUTHORABLE_CONTENT_TYPES } from '@hvl-interaktiv/api-contract';
import { describe, expect, it } from 'vitest';
import { MAX_FILE_SIZE } from '../../src/h5p/H5pConfigFactory.js';
import { libraryLabel } from '../../src/h5p/libraries/packageLibraryCheck.js';
import { LOCALES, t, type Locale } from '../../src/i18n/translate.js';
import { loadH5pTranslationResources } from '../../src/h5p/h5pTranslationResources.js';
import { REPOSITORY_ROOT } from '../../src/learningDesign/content/contentProblem.js';
import { loadEditorTexts } from '../../src/learningDesign/content/editorTextsContent.js';
import { H5P_SERVER_TEXTS_FILES } from '../../src/learningDesign/content/h5pServerTextsContent.js';
import {
  h5pServerTextsSchema,
  type H5pServerTextsFile,
} from '../../src/learningDesign/content/h5pServerTextsYaml.js';
import { PINNED_EDITOR_DIR } from '../../src/learningDesign/content/installedEditorTexts.js';
import { readYamlContentFile } from '../../src/learningDesign/content/yamlContentFile.js';

type Names = Readonly<Record<string, string>>;
/** The web app's texts in one language: the help page's, its purpose text per type, and the types' names. */
const webTexts = (locale: Locale) =>
  JSON.parse(readFileSync(join(REPOSITORY_ROOT, 'apps/web/src/i18n/locales', `${locale}.json`), 'utf8')) as {
    help: Names & { type: Names; combine: Names };
    contentType: Names;
  };
const helpTexts = (locale: Locale): Names => webTexts(locale).help;

/**
 * The types' names in the editor's list: HVL's in nn and nb (D-168, D-170), the library's own title in en, which
 * `npm run content:check` holds to the installed library.
 */
function editorListNames(locale: Locale): Names {
  const language = locale === 'en' ? 'nb' : locale;
  const file = join(REPOSITORY_ROOT, 'content', H5P_SERVER_TEXTS_FILES[language]);
  const loaded = readYamlContentFile<H5pServerTextsFile>(file, h5pServerTextsSchema(language));
  if (!loaded.ok) throw new Error(`${file} cannot be read`);
  return Object.fromEntries(
    Object.entries(loaded.value.titles ?? {}).map(([type, entry]) => [type, entry[locale] ?? '']),
  );
}

const editorFile = (locale: Locale): string => join(PINNED_EDITOR_DIR, 'language', `${locale}.js`);

/**
 * One text of the pinned editor's own language file. The file joins strings with `+`, so it is run as a browser
 * runs it, in a context that holds only the object it assigns to (as `readInstalledEditorEnglish` does).
 */
function editorOwnText(locale: Locale, key: string): string {
  const sandbox = { H5PEditor: { language: {} as Record<string, Record<string, unknown> | undefined> } };
  runInNewContext(readFileSync(editorFile(locale), 'utf8'), sandbox, { timeout: 1000 });
  const text = sandbox.H5PEditor.language.core?.[key];
  return typeof text === 'string' ? text : '';
}

/** The upload tab as the editor shows it: HVL's text where there is one (D-166), else the editor's own. */
const uploadTab = (locale: Locale): string =>
  (locale === 'en' ? undefined : loadEditorTexts()[locale]?.uploadTabLabel) ??
  editorOwnText(locale, 'uploadTabLabel');

/**
 * The name of H5P's button under an activity in a locale, as the pinned server library's translations give it.
 * H5P.com shows it in English whatever the page's language, so the help page names the
 * English one; HVL's own Nynorsk name for it (D-168) is not what H5P.com shows.
 */
const reuseButton = (locale: Locale): string =>
  (loadH5pTranslationResources()[locale]?.client as Record<string, string> | undefined)?.reuse ?? '';

/** A name as the page quotes it: «…» in Norwegian, “…” in English. */
const quoted = (name: string, locale: Locale): string => (locale === 'en' ? `“${name}”` : `«${name}»`);

// WHY: the editor is fetched, not committed (`npm run h5p:fetch-core`). GitHub fetches it, so a missing editor
//      fails there, and the test is skipped only on a machine that has not fetched it.
const EDITOR_FETCHED = existsSync(editorFile('en')) || process.env.CI === 'true';

describe('[PROD-018] the help page names what the server shows by the server’s texts', () => {
  it.each(LOCALES)('[PROD-018] in %s: the save button and the picker’s button', (locale) => {
    // Act
    const help = helpTexts(locale);
    const save = quoted(t('page.editor.save', {}, locale), locale);
    const place = quoted(t('deepLink.submit', {}, locale), locale);
    // Assert
    expect(help.import4).toContain(save);
    expect(help.create4).toContain(save);
    expect(help.canvasModule4).toContain(place);
    expect(help.canvasAssignment3).toContain(place);
  });

  it.each(LOCALES)(
    '[PROD-018] in %s: making an activity from Canvas names the picker’s box by its texts',
    (locale) => {
      // WHY: the box is the server's (D-201); a step that names it otherwise sends the teacher looking for nothing.
      // Act
      const help = helpTexts(locale);
      const named = (key: Parameters<typeof t>[0]) => quoted(t(key, {}, locale), locale);
      // Assert
      expect(help.canvasCreateWhen).toContain(named('deepLink.create.link'));
      expect(help.canvasCreate1).toContain(named('deepLink.create.link'));
      expect(help.canvasCreate3).toContain(named('deepLink.newTag'));
      expect(help.canvasCreate3).toContain(named('deepLink.create.refresh'));
      expect(help.canvasCreate4).toContain(named('deepLink.submit'));
    },
  );

  it.each(LOCALES)(
    '[PROD-018] in %s: the download step names the button as H5P.com shows it, in English',
    (locale) => {
      const step = helpTexts(locale).import1;
      expect(reuseButton('en')).not.toBe('');
      expect(step).toContain(quoted(reuseButton('en'), locale));
      if (locale !== 'en') expect(step).not.toContain(reuseButton(locale));
      expect(step).not.toMatch(/som regel|usually/);
    },
  );

  it.each(LOCALES)(
    '[PROD-018] in %s: a type the editor’s list names otherwise is named that way too',
    (locale) => {
      // Act
      const web = webTexts(locale);
      const list = editorListNames(locale);
      const unnamed = AUTHORABLE_CONTENT_TYPES.filter((type) => {
        const short = type.replace('H5P.', '');
        const purpose = web.help.type[short] ?? '';
        return list[type] !== web.contentType[short] && !purpose.includes(quoted(list[type] ?? '', locale));
      });
      // Assert
      expect(AUTHORABLE_CONTENT_TYPES.filter((type) => !list[type])).toEqual([]);
      expect(unnamed).toEqual([]);
    },
  );

  it.each(LOCALES)(
    '[PROD-018] in %s: the «Kolonne» entry names the piece it now offers as the editor’s list names it (D-204)',
    (locale) => {
      const name = editorListNames(locale)['H5P.MemoryGame'] ?? '';
      expect(name).not.toBe('');
      expect(webTexts(locale).help.combine.Column).toContain(quoted(name, locale));
    },
  );

  it.each(LOCALES)('[PROD-018] in %s: the size limit it names is the server’s own', (locale) => {
    const limit = `${MAX_FILE_SIZE / 1024 ** 2} MB`;
    expect(helpTexts(locale).importFilesSize).toContain(limit);
    expect(helpTexts(locale).importFiles5).toContain(limit);
  });

  it.each(LOCALES)('[PROD-018] in %s: the version rule names the numbers a refusal shows', (locale) => {
    // WHY: a refusal names a library with two numbers («H5P.Column 1.16»), so «the last number» would be read as
    //      the second of those, which must match.
    const shown = libraryLabel({ machineName: 'H5P.Column', majorVersion: 1, minorVersion: 16 }).split(
      ' ',
    )[1];
    expect(helpTexts(locale).importFiles1).toContain(` ${shown}`);
    expect(helpTexts(locale).importFiles1).not.toMatch(/siste|last/);
  });

  it.skipIf(!EDITOR_FETCHED).each(LOCALES)('[PROD-018] in %s: the editor’s upload tab', (locale) => {
    expect(uploadTab(locale)).not.toBe('');
    expect(helpTexts(locale).import2).toContain(quoted(uploadTab(locale), locale));
  });
});
