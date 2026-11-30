/**
 * h5pTextsReach — the texts of the installed content types that an author meets in the editor and that the
 * libraries' own Nynorsk leaves English or Bokmål: field names, help texts, list item names, placeholders and
 * dropdown choices of the ten types and of every piece an author can add inside them, and the words of the editor
 * widgets they load (D-168).
 *
 * Why: HVL's Nynorsk file is meant to cover all of them («everything», the owner's choice of 2026-11-30); this list
 *      lets a test say which are left when a library is updated, instead of a count that only grows stale.
 * Spec: H5P-008
 * Invariants:
 *   - Each library is taken at its newest installed version, as the editor offers it; the pieces are found through
 *     the `library` fields' options, without the pieces HVL refuses (`EXCLUDED_SUB_CONTENT`).
 *   - A text counts when the library's `nn.json` (or, without one, its `nb.json`) lacks it, or has the English or the
 *     Bokmål text there. A text whose English holds markup, an empty one, and a choice whose value is not a plain
 *     word are not counted: the overlay cannot carry them (D-111, D-168).
 * Collaborators: ./h5pTextsCoverage.test.ts, ../../../src/learningDesign/content/installedLibraries.ts.
 * Tests: this module is test support; ./h5pTextsCoverage.test.ts uses it.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ISemanticsEntry } from '@lumieducation/h5p-server/build/src/types.js';
import { HVL_TOP10_CONTENT_TYPES } from '../../../src/h5p/HvlTop10ContentTypeFilter.js';
import { EXCLUDED_SUB_CONTENT } from '../../../src/h5p/semantics/removeDragQuestion.js';
import type { InstalledLibraryCatalogue } from '../../../src/learningDesign/content/installedLibraries.js';

/** One text an author meets that HVL's Nynorsk should give. */
export interface AuthorText {
  /** `H5P.Name major.minor`. */
  readonly library: string;
  /** `label`, `description`, `entity`, `placeholder`, or `option` for a dropdown choice. */
  readonly property: string;
  /** The field's semantics path; a choice adds `=value`. */
  readonly path: string;
  readonly en: string;
}

type Field = ISemanticsEntry & Record<string, unknown>;
type Language = {
  label?: unknown;
  fields?: Language[];
  field?: Language;
  options?: { label?: unknown }[];
} & Record<string, unknown>;

const PROPERTIES = ['label', 'description', 'entity', 'placeholder'] as const;
const PLAIN_VALUE = /^[\w.-]+$/;

/** The newest installed version of a library, as `H5P.Name major.minor`. */
const newest = (catalogue: InstalledLibraryCatalogue, name: string): string | undefined => {
  const version = catalogue.versionsOf(name)[0];
  return version && `${name} ${version.major}.${version.minor}`;
};

/** The ten types and every piece reachable from them, each at its newest installed version. */
export function reachableLibraries(catalogue: InstalledLibraryCatalogue): string[] {
  const found: string[] = [];
  const queue = [...HVL_TOP10_CONTENT_TYPES];
  const seen = new Set<string>();
  const optionsOf = (value: unknown, into: string[]) => {
    if (Array.isArray(value)) value.forEach((item) => optionsOf(item, into));
    else if (typeof value === 'object' && value !== null) {
      const field = value as Field;
      if (field.type === 'library' && Array.isArray(field.options))
        for (const option of field.options as string[]) into.push(option.split(' ')[0] ?? '');
      Object.values(field).forEach((child) => optionsOf(child, into));
    }
  };
  while (queue.length > 0) {
    const name = queue.shift() ?? '';
    if (seen.has(name) || EXCLUDED_SUB_CONTENT.has(name)) continue;
    seen.add(name);
    const library = newest(catalogue, name);
    const semantics = library ? catalogue.semanticsOf(library) : undefined;
    if (!library || !semantics) continue;
    found.push(library);
    const options: string[] = [];
    optionsOf(semantics, options);
    queue.push(...options);
  }
  return found;
}

const needs = (current: unknown, english: string, bokmaal: unknown): boolean =>
  typeof current !== 'string' || current.trim() === english || current === bokmaal;

/** Every text of one library that its own Nynorsk leaves English or Bokmål. */
function textsOf(catalogue: InstalledLibraryCatalogue, library: string): AuthorText[] {
  const semantics = catalogue.semanticsOf(library) ?? [];
  const file = (code: string) =>
    (catalogue.languageFileOf?.(library, code) as { semantics?: Language[] } | undefined)?.semantics;
  const nb = file('nb');
  const nn = file('nn') ?? nb;
  const texts: AuthorText[] = [];
  const visit = (field: Field, own?: Language, bokmaal?: Language, path = '') => {
    for (const property of PROPERTIES) {
      const english = typeof field[property] === 'string' ? (field[property] as string).trim() : '';
      if (english !== '' && !/[<>]/.test(english) && needs(own?.[property], english, bokmaal?.[property]))
        texts.push({ library, property, path, en: english });
    }
    if (field.type === 'select' && Array.isArray(field.options))
      (field.options as { value?: unknown; label?: unknown }[]).forEach((option, index) => {
        const english = typeof option.label === 'string' ? option.label.trim() : '';
        const value =
          typeof option.value === 'string' || typeof option.value === 'number' ? String(option.value) : '';
        if (english === '' || /[<>]/.test(english) || !PLAIN_VALUE.test(value)) return;
        if (needs(own?.options?.[index]?.label, english, bokmaal?.options?.[index]?.label))
          texts.push({ library, property: 'option', path: `${path}=${value}`, en: english });
      });
  };
  const walk = (fields: readonly ISemanticsEntry[], own?: Language[], bokmaal?: Language[], prefix = '') =>
    fields.forEach((entry, index) => {
      const field = entry as Field;
      if (typeof field.name !== 'string') return;
      const path = prefix ? `${prefix}.${field.name}` : field.name;
      visit(field, own?.[index], bokmaal?.[index], path);
      if (field.type === 'group' && Array.isArray(field.fields))
        walk(field.fields, own?.[index]?.fields, bokmaal?.[index]?.fields, path);
      const item = field.field as Field | undefined;
      if (field.type === 'list' && item) {
        visit(item, own?.[index]?.field, bokmaal?.[index]?.field, `${path}[]`);
        if (item.type === 'group' && Array.isArray(item.fields))
          walk(item.fields, own?.[index]?.field?.fields, bokmaal?.[index]?.field?.fields, `${path}[]`);
      }
    });
  walk(semantics, nn, nb);
  return texts;
}

/**
 * The texts an author meets that the libraries' own Nynorsk leaves English or Bokmål.
 * @param catalogue - The installed libraries.
 * @returns One entry per text, in library order.
 */
export function textsAuthorsMeet(catalogue: InstalledLibraryCatalogue): AuthorText[] {
  return reachableLibraries(catalogue).flatMap((library) => textsOf(catalogue, library));
}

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
 * load) that their Nynorsk leaves English or Bokmål; the editors of refused pieces, and a text on several lines,
 * which the overlay cannot carry, are not counted (D-168).
 * @param catalogue - The installed libraries.
 * @param folder - The folder of library folders, to read each `library.json`'s dependencies.
 * @returns One entry per text, with `property` `libraryString` and the string's key as `path`.
 */
export function widgetTextsAuthorsMeet(catalogue: InstalledLibraryCatalogue, folder: string): AuthorText[] {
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
    const own = strings(library, 'nn') ?? bokmaal;
    return Object.entries(english)
      .filter(([, text]) => typeof text === 'string' && !/[<>\n]/.test(text) && text.trim() !== '')
      .filter(([key, text]) => needs(own[key], (text as string).trim(), bokmaal[key]))
      .map(([key, text]) => ({ library, property: 'libraryString', path: key, en: (text as string).trim() }));
  });
}
