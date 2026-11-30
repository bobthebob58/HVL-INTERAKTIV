/**
 * h5pTextsYaml — the zod schemas of `content/h5p-tekstar/`: HVL's Nynorsk and Bokmål texts for the H5P libraries
 * (`library-texts.nn.yaml`, `library-texts.nb.yaml`) and `H5P-010`'s video guidance (`video-guidance.yaml`).
 *
 * Why: ALU and HVL's language advisers edit these texts by hand (D-111, D-082). A typo must stop the start with a
 *      message naming the file, line and key, and a text must never carry markup into the editor's page.
 * Spec: H5P-008, H5P-010
 * Invariants:
 *   - Schemas are strict: an unknown key is a problem at its own line.
 *   - A library is `Name major.minor`; a field path is the shape ../../h5p/languageOverlay/semanticsPath.ts reads;
 *     a library-string key is a plain identifier, never one that would reach a prototype.
 *   - Every text is trimmed, one line (a library string holds as many line breaks as its English, D-171), at most 600
 *     characters and plain: `<` and `>` are refused, because the editor
 *     writes labels, descriptions and library strings into its page as HTML. HVL's own texts (nn, nb and the
 *     guidance) may not hold `"` either: libraries put texts into double-quoted attributes, and a default reaches the
 *     page unescaped (D-111 amendment of 2026-11-05, review). `en` may, since H5P's English labels do and it is
 *     never shown.
 *   - An entry gives `en` (the library's English text) and the text in its file's language, nothing else; the text
 *     holds exactly the placeholders of `en` (`@score`, `:num`), each as often, so the library fills them in.
 *   - A library's section has one group per field property (`FIELD_TEXT_GROUPS`), a dropdown's choices by
 *     `path=value`, and its library strings (D-168).
 * Collaborators: ./h5pTextsContent.ts, ./h5pTextsLibraryChecks.ts, ./contentText.ts, ./textPlaceholders.ts,
 *   ../../h5p/languageOverlay/semanticsPath.ts.
 * Tests: apps/server/test/learningDesign/content/h5pTextsContent.test.ts,
 *   apps/server/test/learningDesign/content/h5pTextsGroups.test.ts
 */
import { z } from 'zod';
import { SEMANTICS_PATH } from '../../h5p/languageOverlay/semanticsPath.js';
import { contentText } from './contentText.js';
import { checkSameLines, checkSamePlaceholders } from './textPlaceholders.js';

/** Whether HVL's language advisers and ALU have reviewed a file (Q2, Q17). */
export const H5P_TEXTS_STATUSES = ['draft', 'reviewed'] as const;

/** The longest text, in characters (the longest guidance is about 400). */
export const H5P_TEXT_MAX_LENGTH = 600;

const LIBRARY_VERSION = /^[A-Za-z][\w.]* \d+\.\d+$/;
const STRING_KEY = /^[A-Za-z][\w-]*$/;
const UNSAFE_KEYS: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);

// SECURITY: the editor writes labels, descriptions and library strings into its page as HTML (D-111).
const plain = (singleLine: boolean) =>
  contentText({ maxLength: H5P_TEXT_MAX_LENGTH, singleLine }).refine(
    (text) => !/[<>]/.test(text),
    'must not hold < or > (the texts are plain text, not HTML)',
  );

// SECURITY: libraries build double-quoted attributes from these texts (DragNBar's `title="' + H5PEditor.t(…) + '"`,
// CoursePresentation's `aria-label="'+this.cp.l10n.…+'"`), and the editor stores a default unescaped where it
// escapes what an author types (h5peditor.js, h5peditor-text.js), so a `"` would end the attribute (D-111).
const own = (text: ReturnType<typeof plain>) =>
  text.refine((value) => !value.includes('"'), 'must not hold " (write «» for quotation marks)');
const plainText = plain(true);
const ownText = own(plainText);

/** `H5P.Name major.minor`, as a key or a value. */
export const libraryVersionText = z
  .string()
  .regex(LIBRARY_VERSION, 'is not a library version (write H5P.Name major.minor, e.g. H5P.MultiChoice 1.16)');

/** A semantics path such as `UI.submitAnswerButton` or `branchingScenario.content[].proceedButtonText`. */
export const fieldPathText = z
  .string()
  .regex(SEMANTICS_PATH, 'is not a field path (field names joined by ".", a list item written name[])');

const stringKey = z
  .string()
  .regex(STRING_KEY, 'is not a library string key (letters, digits, "_" and "-")')
  .refine((key) => !UNSAFE_KEYS.has(key), 'is not a library string key');

const entryOf = <L extends 'nn' | 'nb'>(language: L) =>
  z
    .strictObject({ en: plainText, [language]: ownText } as { en: typeof plainText } & Record<
      L,
      typeof ownText
    >)
    .superRefine((entry, context) => checkSamePlaceholders(entry, language, context));

const [plainLines, ownLines] = [plain(false), own(plain(false))];
/** A library string: like the other entries, but with as many line breaks as its English (the textual editors' help
 * and examples, D-171); the rest of the text rule holds. */
const libraryStringOf = <L extends 'nn' | 'nb'>(language: L) =>
  z
    .strictObject({ en: plainLines, [language]: ownLines } as { en: typeof plainLines } & Record<
      L,
      typeof ownLines
    >)
    .superRefine((entry, context) => checkSameLines(entry, language, context));

/**
 * The groups of a library's section that each set one property of a field, with that property: the text a new
 * activity starts with, the field's name, its help text, a list's item name and the field's placeholder (D-168).
 */
export const FIELD_TEXT_GROUPS = [
  ['defaults', 'default'],
  ['labels', 'label'],
  ['descriptions', 'description'],
  ['entities', 'entity'],
  ['placeholders', 'placeholder'],
] as const;

/** A group of field texts, e.g. `labels`. */
export type FieldTextGroup = (typeof FIELD_TEXT_GROUPS)[number][0];

/** Every group of a library's section: the field groups, a dropdown's choices and the library strings. */
export const LIBRARY_TEXT_GROUPS = [
  ...FIELD_TEXT_GROUPS.map(([group]) => group),
  'options',
  'libraryStrings',
] as const;

// A dropdown's choice: its field's path, `=`, and the choice's value, e.g. `behaviour.mode=auto` (D-168).
const OPTION_KEY = new RegExp(`^(${SEMANTICS_PATH.source.slice(1, -1)})=([\\w.-]+)$`);

/** A dropdown choice's key, e.g. `behaviour.mode=auto`. */
export const optionKeyText = z
  .string()
  .regex(OPTION_KEY, 'is not a dropdown choice (the field path, = and the value, e.g. behaviour.mode=auto)');

/**
 * Splits a dropdown choice's key into its field's path and the choice's value.
 * @param key - A key `optionKeyText` accepted, e.g. `behaviour.mode=auto`.
 * @returns e.g. `{ path: 'behaviour.mode', value: 'auto' }`.
 * @spec H5P-008
 */
export function parseOptionKey(key: string): { readonly path: string; readonly value: string } {
  const at = key.indexOf('=');
  return { path: key.slice(0, at), value: key.slice(at + 1) };
}

const sectionOf = <L extends 'nn' | 'nb'>(language: L) => {
  const entries = z.record(fieldPathText, entryOf(language)).optional();
  return z.strictObject({
    ...Object.fromEntries(FIELD_TEXT_GROUPS.map(([group]) => [group, entries])),
    options: z.record(optionKeyText, entryOf(language)).optional(),
    libraryStrings: z.record(stringKey, libraryStringOf(language)).optional(),
  } as Record<(typeof LIBRARY_TEXT_GROUPS)[number], typeof entries>);
};

/**
 * The schema of `library-texts.<language>.yaml`.
 * @param language - `nn` or `nb`: the key of each entry's translated text.
 * @returns A strict schema of `{ status, libraries }`.
 * @spec H5P-008
 */
export const libraryTextsSchema = <L extends 'nn' | 'nb'>(language: L) =>
  z.strictObject({
    status: z.enum(H5P_TEXTS_STATUSES),
    libraries: z.record(libraryVersionText, sectionOf(language)),
  });

/** One entry of a library-texts file: the English text and its translation under the file's language. */
export type LibraryTextEntry = { readonly en: string } & Readonly<Partial<Record<'nn' | 'nb', string>>>;

/** The parts of one library in a library-texts file. */
export type LibraryTextsSection = Readonly<
  Partial<Record<(typeof LIBRARY_TEXT_GROUPS)[number], Readonly<Record<string, LibraryTextEntry>>>>
>;

/** A loaded library-texts file. */
export interface LibraryTextsFile {
  readonly status: (typeof H5P_TEXTS_STATUSES)[number];
  readonly libraries: Readonly<Record<string, LibraryTextsSection>>;
}

/**
 * How many entries a library-texts file has, over every group of every library.
 * @param file - A loaded library-texts file.
 * @returns The number of entries.
 * @spec H5P-008
 */
export const libraryTextsCount = (file: LibraryTextsFile): number =>
  Object.values(file.libraries).reduce(
    (sum, section) =>
      sum + LIBRARY_TEXT_GROUPS.reduce((part, group) => part + Object.keys(section[group] ?? {}).length, 0),
    0,
  );

/** The schema of `video-guidance.yaml`: the guidance in three languages and the video fields it goes under. */
export const videoGuidanceSchema = z.strictObject({
  status: z.enum(H5P_TEXTS_STATUSES),
  description: z.strictObject({ nn: ownText, nb: ownText, en: ownText }),
  fields: z
    .array(z.strictObject({ library: libraryVersionText, field: fieldPathText }))
    .min(1, 'must list at least one video field'),
});

/** A loaded `video-guidance.yaml`. */
export type VideoGuidanceFile = z.infer<typeof videoGuidanceSchema>;
