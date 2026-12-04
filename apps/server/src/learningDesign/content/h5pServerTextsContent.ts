/**
 * h5pServerTextsContent — the H5P server texts' part of the content: loads `content/h5p-tekstar/h5p-server-texts.nn.yaml`
 * and `.nb.yaml` (HVL's Nynorsk and Bokmål for the H5P server library's licence and metadata forms, core words and
 * library names, D-168, D-170), checks each against the server library's English and returns what the translation
 * function lays over its own «nn» and «nb».
 *
 * Why: the texts are ALU's to edit without code (D-168, D-082). The server's start-up loads them with the rest of
 *      `content/` and refuses a broken file. The server library's English files come with the installed package, so
 *      every load compares each `en` with them; `npm run content:check` also compares the names with the installed
 *      libraries' titles (../../h5p/hvlServerTextResources.ts uses the texts).
 * Spec: H5P-008
 * Invariants:
 *   - Each file is optional: no file is "no texts", and the server library keeps its own texts in that language.
 *   - Every problem names the file and the line or key; nothing is returned when there is any problem.
 *   - A key of `copyright-semantics`, `metadata-semantics` or `client` must be a text of that namespace in the server
 *     library's `en.json` (its own key, never an inherited name such as `toString`), and `en` exactly that text.
 *   - A name's key must be an installed library and `en` its newest version's title, where `content:check` passes the
 *     installed libraries; at start-up only its shape is checked.
 * Collaborators: ./loadStudioContent.ts (calls it), ./runContentCheck.ts (the summary), ./h5pServerTextsYaml.ts,
 *   ./contentSource.ts, ./installedLibraries.ts, ../../h5p/h5pTranslationResources.ts (the English files).
 * Tests: apps/server/test/learningDesign/content/h5pServerTextsContent.test.ts
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { h5pTranslationsDirectory } from '../../h5p/h5pTranslationResources.js';
import { REPOSITORY_ROOT, type ContentProblem } from './contentProblem.js';
import { problemAt, readContentSource, type ContentSource } from './contentSource.js';
import { deepFreeze } from './deepFreeze.js';
import {
  h5pServerTextsSchema,
  SERVER_TEXT_LANGUAGES,
  SERVER_TEXT_NAMESPACES,
  type H5pServerTextsFile,
  type ServerTextLanguage,
  type ServerTextNamespace,
} from './h5pServerTextsYaml.js';
import type { InstalledLibraryCatalogue } from './installedLibraries.js';
import { studioContentFile, type StudioContentContext } from './studioContentContext.js';
import { StudioContentError } from './StudioContentError.js';
import { contentLoadFailed, type ContentLoadResult } from './yamlContentFile.js';

/** The files, relative to the content folder; each may be absent. */
export const H5P_SERVER_TEXTS_FILES = {
  nn: 'h5p-tekstar/h5p-server-texts.nn.yaml',
  nb: 'h5p-tekstar/h5p-server-texts.nb.yaml',
} as const satisfies Record<ServerTextLanguage, string>;

/** HVL's texts of one language by group and key: the three namespaces' keys, and `titles` by machine name. */
export type H5pServerTexts = Readonly<
  Partial<Record<ServerTextNamespace | 'titles', Readonly<Record<string, string>>>>
>;

/** HVL's texts by language (D-170), and the English title of each piece they name (D-204). */
export type H5pServerTextsByLanguage = Readonly<Partial<Record<ServerTextLanguage, H5pServerTexts>>> & {
  /** The `en` of each `titles` entry, by machine name: the library's own title, for a message in English. */
  readonly englishTitles?: Readonly<Record<string, string>>;
};

/** The loaded H5P server texts. */
export interface H5pServerTextsContent {
  readonly texts: H5pServerTextsByLanguage;
  /** The number of texts per language and whether a file is still a draft; undefined while there is no file. */
  readonly summary?: { readonly nn: number; readonly nb: number; readonly draft: boolean };
}

/** The server library's English texts of one namespace (`<namespace>/en.json`). */
function englishOf(namespace: ServerTextNamespace): Readonly<Record<string, unknown>> {
  const file = join(h5pTranslationsDirectory(), namespace, 'en.json');
  return JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
}

function englishProblems(source: ContentSource<H5pServerTextsFile>): ContentProblem[] {
  const problems: ContentProblem[] = [];
  for (const namespace of SERVER_TEXT_NAMESPACES) {
    const entries = Object.entries(source.value[namespace] ?? {});
    const english = entries.length > 0 ? englishOf(namespace) : {};
    for (const [key, entry] of entries) {
      const text = Object.hasOwn(english, key) ? english[key] : undefined;
      if (typeof text !== 'string')
        problems.push(problemAt(source, [namespace, key], 'is not a text of the H5P server library'));
      else if (text.trim() !== entry.en)
        problems.push(
          problemAt(
            source,
            [namespace, key, 'en'],
            `is not the H5P server library’s English text: «${text.trim()}»`,
          ),
        );
    }
  }
  return problems;
}

function titleProblems(
  source: ContentSource<H5pServerTextsFile>,
  catalogue: InstalledLibraryCatalogue,
): ContentProblem[] {
  return Object.entries(source.value.titles ?? {}).flatMap(([name, entry]): ContentProblem[] => {
    const newest = catalogue.versionsOf(name)[0];
    if (!newest) return [problemAt(source, ['titles', name], 'is not an installed library')];
    const title = catalogue.titleOf?.(`${name} ${newest.major}.${newest.minor}`);
    return title === undefined || title.trim() === entry.en
      ? []
      : [
          problemAt(
            source,
            ['titles', name, 'en'],
            `is not the installed library’s title: «${title.trim()}»`,
          ),
        ];
  });
}

/**
 * Loads and checks the H5P server texts.
 * @param context - The content folder and (from `content:check`) the installed libraries.
 * @returns The texts and their summary, or every problem in the file.
 * @spec H5P-008
 */
export function loadH5pServerTextsContent(
  context: StudioContentContext,
): ContentLoadResult<H5pServerTextsContent> {
  const files = SERVER_TEXT_LANGUAGES.map((language) => ({
    language,
    path: studioContentFile(context, H5P_SERVER_TEXTS_FILES[language]),
  })).filter(({ path }) => existsSync(path));
  if (files.length === 0) return { ok: true, value: deepFreeze({ texts: {} }) };
  const texts: Partial<Record<ServerTextLanguage, H5pServerTexts>> = {};
  const englishTitles: Record<string, string> = {};
  const counts = { nn: 0, nb: 0 };
  const problems: ContentProblem[] = [];
  let draft = false;
  for (const { language, path } of files) {
    const loaded = readContentSource<H5pServerTextsFile>(path, h5pServerTextsSchema(language), 'yaml');
    if (!loaded.ok) {
      problems.push(...loaded.problems);
      continue;
    }
    problems.push(...englishProblems(loaded));
    const libraries = context.installedLibraries;
    if (libraries?.kind === 'installed') problems.push(...titleProblems(loaded, libraries.catalogue));
    const own: Partial<Record<ServerTextNamespace | 'titles', Record<string, string>>> = {};
    for (const group of [...SERVER_TEXT_NAMESPACES, 'titles'] as const) {
      const entries = Object.entries(loaded.value[group] ?? {});
      if (entries.length > 0)
        own[group] = Object.fromEntries(entries.map(([key, entry]) => [key, entry[language] ?? '']));
      counts[language] += entries.length;
    }
    texts[language] = own;
    for (const [name, entry] of Object.entries(loaded.value.titles ?? {})) englishTitles[name] ??= entry.en;
    draft ||= loaded.value.status === 'draft';
  }
  if (problems.length > 0) return contentLoadFailed(problems);
  return {
    ok: true,
    value: deepFreeze({ texts: { ...texts, englishTitles }, summary: { ...counts, draft } }),
  };
}

/**
 * This section's part of the one-line `npm run content:check` summary.
 * @param content - The loaded H5P server texts.
 * @returns e.g. `H5P server texts: 290 in nn (draft)`, or undefined while there is no file.
 * @spec H5P-008
 */
export function describeH5pServerTextsContent(content: H5pServerTextsContent): string | undefined {
  const { summary } = content;
  return (
    summary && `H5P server texts: ${summary.nn} in nn, ${summary.nb} in nb${summary.draft ? ' (draft)' : ''}`
  );
}

/**
 * Loads only the H5P server texts, for an engine built without the start-up's content (the seed command, tests).
 * @param root - The content folder; the repository's `content/` by default.
 * @returns The texts (empty while the folder has no file).
 * @throws StudioContentError listing every problem in the file.
 * @spec H5P-008
 */
export function loadH5pServerTexts(
  root: string = join(REPOSITORY_ROOT, 'content'),
): H5pServerTextsByLanguage {
  const loaded = loadH5pServerTextsContent({ root: resolve(root), phases: undefined, references: undefined });
  if (!loaded.ok) throw new StudioContentError(loaded.problems);
  return loaded.value.texts;
}
