/**
 * h5pServerTextsYaml — the zod schema of `content/h5p-tekstar/h5p-server-texts.nn.yaml` and `.nb.yaml`: HVL's
 * Nynorsk and Bokmål texts for the H5P server library we use (Lumi): its licence form, its metadata form, the
 * player's and editor's core words, and the names of the content types and pieces (D-168, D-170).
 *
 * Why: the server library has Nynorsk and Bokmål texts of its own, but leaves some words English, mostly the names of
 *      licences, and HVL chooses its own words. ALU and HVL's language advisers edit these texts by hand (D-168,
 *      D-082), so a typo must stop the start with a message naming the file, line and key, and a text must never carry
 *      markup into a page.
 * Spec: H5P-008
 * Invariants:
 *   - Strict: the four groups only (`copyright-semantics`, `metadata-semantics`, `client`, `titles`), each entry
 *     `{ en, nn }` (or `{ en, nb }` in the Bokmål file) and nothing else.
 *   - A text key is the server library's own spelling (`license-extras`, `40-international`), never one that would
 *     reach a prototype; a name's key is a machine name such as `H5P.Column`.
 *   - SECURITY: HVL's text is one line and holds none of `<`, `>`, `&`, `"`, `'` and `` ` ``, as D-166's editor texts:
 *     the forms and the player join these texts into markup and into attributes in double quotation marks. `en` may
 *     hold `&`, `"` and `'` (it is never shown), but not markup: a text whose English holds markup is left as it is.
 *   - HVL's text holds exactly the placeholders of its `en` (`:num`, `:title`), each as often (./textPlaceholders.ts).
 * Collaborators: ./h5pServerTextsContent.ts, ./contentText.ts, ./textPlaceholders.ts.
 * Tests: apps/server/test/learningDesign/content/h5pServerTextsContent.test.ts
 */
import { z } from 'zod';
import { contentText } from './contentText.js';
import { H5P_TEXT_MAX_LENGTH, H5P_TEXTS_STATUSES } from './h5pTextsYaml.js';
import { checkSamePlaceholders } from './textPlaceholders.js';

/** The groups of the file that are namespaces of the server library's own translation files. */
export const SERVER_TEXT_NAMESPACES = ['copyright-semantics', 'metadata-semantics', 'client'] as const;

/** A namespace of the server library's translation files that HVL's file gives texts for. */
export type ServerTextNamespace = (typeof SERVER_TEXT_NAMESPACES)[number];

const TEXT_KEY = /^[A-Za-z0-9][A-Za-z0-9-]*$/;
const MACHINE_NAME = /^[A-Za-z][A-Za-z0-9]*\.[A-Za-z][A-Za-z0-9]*$/;
const UNSAFE_KEYS: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);

const englishText = contentText({ maxLength: H5P_TEXT_MAX_LENGTH }).refine(
  (text) => !/[<>]/.test(text),
  'must not hold < or > (a text whose English holds markup is left to the server library)',
);

// SECURITY: the forms and the player join these texts into markup and double-quoted attributes (D-166, D-168).
const ownText = contentText({ maxLength: H5P_TEXT_MAX_LENGTH }).refine(
  (text) => !/[<>&"'`]/.test(text),
  'must not hold < > & " \' or ` (write «» for quotation marks, ’ for an apostrophe and «og» for &)',
);

/** The languages that have a server-texts file. */
export const SERVER_TEXT_LANGUAGES = ['nn', 'nb'] as const;

/** A language with a server-texts file. */
export type ServerTextLanguage = (typeof SERVER_TEXT_LANGUAGES)[number];

const entryOf = (language: ServerTextLanguage) =>
  z
    .strictObject({ en: englishText, [language]: ownText } as { en: typeof englishText; nn: typeof ownText })
    .superRefine((parsed, context) => checkSamePlaceholders(parsed, language, context));

const textKey = z
  .string()
  .regex(TEXT_KEY, 'is not a text key of the H5P server library (letters, digits and "-")')
  .refine((key) => !UNSAFE_KEYS.has(key), 'is not a text key of the H5P server library');

const machineName = z.string().regex(MACHINE_NAME, 'is not a library name (write H5P.Name, e.g. H5P.Column)');

/**
 * The schema of `h5p-server-texts.<language>.yaml`.
 * @param language - `nn` or `nb`: the key of each entry's translated text.
 * @returns A strict schema of the status and the four groups.
 * @spec H5P-008
 */
export const h5pServerTextsSchema = (language: ServerTextLanguage) => {
  const entry = entryOf(language);
  return z.strictObject({
    status: z.enum(H5P_TEXTS_STATUSES),
    'copyright-semantics': z.record(textKey, entry).optional(),
    'metadata-semantics': z.record(textKey, entry).optional(),
    client: z.record(textKey, entry).optional(),
    titles: z.record(machineName, entry).optional(),
  });
};

/** One entry of the file: the server library's English and HVL's text in the file's language. */
export type H5pServerTextEntry = { readonly en: string } & Readonly<
  Partial<Record<ServerTextLanguage, string>>
>;

/** A loaded `h5p-server-texts.<language>.yaml`. */
export interface H5pServerTextsFile {
  readonly status: (typeof H5P_TEXTS_STATUSES)[number];
  readonly 'copyright-semantics'?: Readonly<Record<string, H5pServerTextEntry>>;
  readonly 'metadata-semantics'?: Readonly<Record<string, H5pServerTextEntry>>;
  readonly client?: Readonly<Record<string, H5pServerTextEntry>>;
  readonly titles?: Readonly<Record<string, H5pServerTextEntry>>;
}
