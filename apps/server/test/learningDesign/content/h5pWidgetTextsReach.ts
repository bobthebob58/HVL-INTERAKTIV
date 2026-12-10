/**
 * h5pWidgetTextsReach — the words of the editor widgets (`H5PEditor.*`) that the ten types and their pieces load, and
 * that the widgets' own Nynorsk leaves English or Bokmål, or their own Bokmål English (D-168, D-170, D-171).
 *
 * Why: HVL's files are meant to cover all of them («everything»); this list lets a test say which are left when a
 *      library is updated.
 * Spec: H5P-008
 * Invariants:
 *   - The widgets are found through the `library.json` dependencies of the libraries ./h5pTextsReach.ts reaches; the
 *     editors of refused pieces are not counted. A text on several lines is counted (D-171), markup is not.
 * Collaborators: ./h5pTextsReach.ts, ./h5pTextsCoverage.test.ts.
 * Tests: this module is test support; ./h5pTextsCoverage.test.ts uses it.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { EXCLUDED_SUB_CONTENT } from '../../../src/h5p/semantics/excludedEditorChoices.js';
import type { InstalledLibraryCatalogue } from '../../../src/learningDesign/content/installedLibraries.js';
import { needs, reachableLibraries, type AuthorText, type TextLanguage } from './h5pTextsReach.js';

type Dependency = { machineName?: unknown; majorVersion?: unknown; minorVersion?: unknown };

/** The libraries a library's `library.json` loads with it, in the editor and in the page. */
function dependenciesOf(folder: string, library: string): string[] {
  const [name, version] = library.split(' ');
  const file = join(folder, `${name}-${version}`, 'library.json');
  if (!existsSync(file)) return [];
  const json = JSON.parse(readFileSync(file, 'utf8')) as Record<string, Dependency[] | undefined>;
  return [...(json.editorDependencies ?? []), ...(json.preloadedDependencies ?? [])].map(
    (dependency) =>
      `${String(dependency.machineName)} ${String(dependency.majorVersion)}.${String(dependency.minorVersion)}`,
  );
}

/**
 * The editor widgets' own words (the `libraryStrings` of the `H5PEditor.*` libraries the ten types and their pieces
 * load) that their Nynorsk leaves English or Bokmål, or their Bokmål English; the editors of refused pieces are not
 * counted (D-168), and a text on several lines is (D-171).
 * @param catalogue - The installed libraries.
 * @param folder - The folder of library folders, to read each `library.json`'s dependencies.
 * @param language - `nn` (the default) or `nb`.
 * @returns One entry per text, with `property` `libraryString` and the string's key as `path`.
 */
export function widgetTextsAuthorsMeet(
  catalogue: InstalledLibraryCatalogue,
  folder: string,
  language: TextLanguage = 'nn',
): AuthorText[] {
  const seen = new Set<string>();
  const queue = reachableLibraries(catalogue);
  while (queue.length > 0) {
    const library = queue.shift() ?? '';
    if (seen.has(library)) continue;
    seen.add(library);
    queue.push(...dependenciesOf(folder, library));
  }
  const refused = [...EXCLUDED_SUB_CONTENT].map((name) => name.replace('H5P.', 'H5PEditor.'));
  const widgets = [...seen].filter(
    (library) => library.startsWith('H5PEditor.') && !refused.includes(library.split(' ')[0] ?? ''),
  );
  const strings = (library: string, code: string) =>
    (catalogue.languageFileOf?.(library, code) as { libraryStrings?: Record<string, unknown> } | undefined)
      ?.libraryStrings;
  return widgets.flatMap((library) => {
    const english = strings(library, 'en') ?? strings(library, '.en') ?? {};
    const bokmaal = strings(library, 'nb') ?? {};
    const [own, other] = language === 'nn' ? [strings(library, 'nn') ?? bokmaal, bokmaal] : [bokmaal, {}];
    return Object.entries(english)
      .filter(([, text]) => typeof text === 'string' && !/[<>]/.test(text) && text.trim() !== '')
      .filter(([key, text]) => needs(own[key], (text as string).trim(), other[key]))
      .map(([key, text]) => ({ library, property: 'libraryString', path: key, en: (text as string).trim() }));
  });
}
