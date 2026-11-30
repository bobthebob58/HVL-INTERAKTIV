/**
 * h5pServerTextsYaml — the zod schema of `content/h5p-tekstar/h5p-server-texts.nn.yaml`: HVL's Nynorsk texts for
 * the H5P server library we use (Lumi): its licence form, its metadata form, the player's and editor's core words,
 * and the names of the content types and pieces.
 *
 * Why: the server library's own «nn» files are copies of its Bokmål ones, and a third of its core words have no
 *      Norwegian at all. ALU and HVL's language advisers edit these texts by hand (D-168, D-082), so a typo must stop
 *      the start with a message naming the file, line and key, and a text must never carry markup into a page.
 * Spec: H5P-008
 * Invariants:
 *   - Strict: the four groups only (`copyright-semantics`, `metadata-semantics`, `client`, `titles`), each entry
 *     `{ en, nn }` and nothing else.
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

const entry = z
  .strictObject({ en: englishText, nn: ownText })
  .superRefine((parsed, context) => checkSamePlaceholders(parsed, 'nn', context));

const textKey = z
  .string()
  .regex(TEXT_KEY, 'is not a text key of the H5P server library (letters, digits and "-")')
  .refine((key) => !UNSAFE_KEYS.has(key), 'is not a text key of the H5P server library');

const machineName = z.string().regex(MACHINE_NAME, 'is not a library name (write H5P.Name, e.g. H5P.Column)');

/** The schema of `h5p-server-texts.nn.yaml`. */
export const h5pServerTextsSchema = z.strictObject({
  status: z.enum(H5P_TEXTS_STATUSES),
  'copyright-semantics': z.record(textKey, entry).optional(),
  'metadata-semantics': z.record(textKey, entry).optional(),
  client: z.record(textKey, entry).optional(),
  titles: z.record(machineName, entry).optional(),
});

/** A loaded `h5p-server-texts.nn.yaml`. */
export type H5pServerTextsFile = z.infer<typeof h5pServerTextsSchema>;
