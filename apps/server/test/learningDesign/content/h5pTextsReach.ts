/**
 * h5pTextsReach — the texts of the installed content types that an author or a learner meets and that the libraries'
 * own Nynorsk leaves English or Bokmål, or their own Bokmål leaves English: field names, help texts, list item names,
 * placeholders, dropdown choices and the learners' default texts of the ten types and of every piece an author can
 * add inside them, and the words of the editor widgets they load (D-168, D-169, D-170).
 *
 * Why: HVL's Nynorsk file is meant to cover all of them, so that no author or learner meets English or
 *      Bokmål; this list lets a test say which are left when a library is updated, instead of a count that
 *      only grows stale.
 * Spec: H5P-008
 * Invariants:
 *   - Each library is taken at its newest installed version, as the editor offers it; the pieces are found through
 *     the `library` fields' options, without the pieces HVL refuses (`EXCLUDED_SUB_CONTENT`).
 *   - A text counts when the library's `nn.json` (or its `nb.json`) lacks it or has the English or Bokmål text there;
 *     for Bokmål, when `nb.json` lacks it or has the English. Markup, an empty text and a choice whose value is not a
 *     plain word are not counted (D-111, D-168); a default counts only on a text field and only when it is words, not
 *     a setting such as a colour, a number or a lone placeholder (D-169).
 * Collaborators: ./h5pTextsCoverage.test.ts, ./h5pWidgetTextsReach.ts (the widgets' words),
 *   ../../../src/learningDesign/content/installedLibraries.ts.
 * Tests: this module is test support; ./h5pTextsCoverage.test.ts uses it.
 */
import type { ISemanticsEntry } from '@lumieducation/h5p-server/build/src/types.js';
import { HVL_TOP10_CONTENT_TYPES } from '../../../src/h5p/HvlTop10ContentTypeFilter.js';
import { EXCLUDED_SUB_CONTENT } from '../../../src/h5p/semantics/excludedEditorChoices.js';
import type { InstalledLibraryCatalogue } from '../../../src/learningDesign/content/installedLibraries.js';
import { isTextDefault } from '../../../src/learningDesign/content/textDefaults.js';

/** One text an author meets that HVL's Nynorsk should give. */
export interface AuthorText {
  /** `H5P.Name major.minor`. */
  readonly library: string;
  /** `default`, `label`, `description`, `entity`, `placeholder`, or `option` for a dropdown choice. */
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

const PROPERTIES = ['default', 'label', 'description', 'entity', 'placeholder'] as const;
const PLAIN_VALUE = /^[\w.-]+$/;
/** A language HVL's overlay writes texts in. */
export type TextLanguage = 'nn' | 'nb';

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

/** Tells whether a library's own text leaves the English (or, in Nynorsk, the Bokmål) in place. */
export const needs = (current: unknown, english: string, bokmaal: unknown): boolean =>
  typeof current !== 'string' || current.trim() === english || current === bokmaal;
/** Every text of one library that its own language file leaves English (or, for Nynorsk, Bokmål). */
function textsOf(
  catalogue: InstalledLibraryCatalogue,
  library: string,
  language: TextLanguage,
): AuthorText[] {
  const semantics = catalogue.semanticsOf(library) ?? [];
  const file = (code: string) =>
    (catalogue.languageFileOf?.(library, code) as { semantics?: Language[] } | undefined)?.semantics;
  const nb = file('nb');
  const own = language === 'nn' ? (file('nn') ?? nb) : nb;
  const other = language === 'nn' ? nb : undefined;
  const texts: AuthorText[] = [];
  const visit = (field: Field, own?: Language, bokmaal?: Language, path = '') => {
    for (const property of PROPERTIES) {
      const english = typeof field[property] === 'string' ? (field[property] as string).trim() : '';
      const kept =
        english === '' || /[<>]/.test(english) || (property === 'default' && !isTextDefault(field, english));
      if (!kept && needs(own?.[property], english, bokmaal?.[property]))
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
  walk(semantics, own, other);
  return texts;
}

/**
 * The texts an author or a learner meets that the libraries' own language files leave English (or Bokmål in nn).
 * @param catalogue - The installed libraries.
 * @param language - `nn` (the default) or `nb`.
 * @returns One entry per text, in library order.
 */
export function textsAuthorsMeet(
  catalogue: InstalledLibraryCatalogue,
  language: TextLanguage = 'nn',
): AuthorText[] {
  return reachableLibraries(catalogue).flatMap((library) => textsOf(catalogue, library, language));
}
