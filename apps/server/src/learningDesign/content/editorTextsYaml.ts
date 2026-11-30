/**
 * editorTextsYaml — the zod schema of `content/h5p-tekstar/editor-texts.nn.yaml` and `editor-texts.nb.yaml`: HVL's
 * Nynorsk and Bokmål texts for H5P's editor itself (`H5PEditor.language.core`).
 *
 * Why: ALU and HVL's language advisers edit these texts by hand (D-166, D-082). A typo must stop the start with a
 *      message naming the file, line and key, and a text must never carry markup or end an attribute in the editor.
 * Spec: H5P-008
 * Invariants:
 *   - The schema is strict: an unknown key is a problem at its own line.
 *   - A key is a plain identifier (letters and digits), never one that would reach a prototype.
 *   - Every text is trimmed, one line and at most 600 characters. `en` holds no `<` or `>`; HVL's text holds none of
 *     `<`, `>`, `&`, `"`, `'` and `` ` ``: H5P's editor joins its texts into markup and into attributes in double
 *     quotation marks, and shows some as plain text, where an `&` entity would read as written; `'` and `` ` `` are
 *     refused as a margin (D-166).
 *   - HVL's text holds exactly the placeholders of its `en` (`:title`, `%lib`), each as often, so H5P fills them.
 * Collaborators: ./editorTextsContent.ts, ./contentText.ts.
 * Tests: apps/server/test/learningDesign/content/editorTextsContent.test.ts
 */
import { z } from 'zod';
import { contentText } from './contentText.js';
import { H5P_TEXT_MAX_LENGTH, H5P_TEXTS_STATUSES } from './h5pTextsYaml.js';

/** The interface languages that have an editor-texts file. */
export const EDITOR_TEXT_LANGUAGES = ['nn', 'nb'] as const;

/** An interface language with an editor-texts file. */
export type EditorTextLanguage = (typeof EDITOR_TEXT_LANGUAGES)[number];

const CORE_KEY = /^[A-Za-z][A-Za-z0-9]*$/;
const UNSAFE_KEYS: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);
const PLACEHOLDER = /[:%][A-Za-z]+/g;

const englishText = contentText({ maxLength: H5P_TEXT_MAX_LENGTH }).refine(
  (text) => !/[<>]/.test(text),
  'must not hold < or > (a text whose English holds markup is left to the editor)',
);

// SECURITY: H5P's editor joins these texts into markup and into attributes in double quotation marks; ' and ` are
// refused as a margin, and & because some places show a text as plain text (D-166).
const ownText = contentText({ maxLength: H5P_TEXT_MAX_LENGTH }).refine(
  (text) => !/[<>&"'`]/.test(text),
  'must not hold < > & " \' or ` (write «» for quotation marks, ’ for an apostrophe and «og» for &)',
);

/** The placeholders of a text, sorted, each as often as it occurs. */
export const placeholdersOf = (text: string): string[] => (text.match(PLACEHOLDER) ?? []).sort();

const coreKey = z
  .string()
  .regex(CORE_KEY, 'is not an editor text key (letters and digits)')
  .refine((key) => !UNSAFE_KEYS.has(key), 'is not an editor text key');

const entryOf = <L extends EditorTextLanguage>(language: L) =>
  z
    .strictObject({ en: englishText, [language]: ownText } as { en: typeof englishText } & Record<
      L,
      typeof ownText
    >)
    .superRefine((parsed, context) => {
      const entry = parsed as unknown as Readonly<Record<string, string>>;
      const english = placeholdersOf(entry.en ?? '').join(' ');
      if (placeholdersOf(entry[language] ?? '').join(' ') !== english)
        context.addIssue({
          code: 'custom',
          path: [language],
          message: `must hold the placeholders of en, each as often (${english || 'none'})`,
        });
    });

/**
 * The schema of `editor-texts.<language>.yaml`.
 * @param language - `nn` or `nb`: the key of each entry's translated text.
 * @returns A strict schema of `{ status, core }`.
 * @spec H5P-008
 */
export const editorTextsSchema = <L extends EditorTextLanguage>(language: L) =>
  z.strictObject({
    status: z.enum(H5P_TEXTS_STATUSES),
    core: z.record(coreKey, entryOf(language)),
  });

/** One entry: the editor's English text and HVL's text under the file's language. */
export type EditorTextEntry = { readonly en: string } & Readonly<Partial<Record<EditorTextLanguage, string>>>;

/** A loaded editor-texts file. */
export interface EditorTextsFile {
  readonly status: (typeof H5P_TEXTS_STATUSES)[number];
  readonly core: Readonly<Record<string, EditorTextEntry>>;
}
