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
 *   - Every text is trimmed, one line and at most 600 characters. `en` holds no `<` or `>`, except the one sentence on
 *     the upload tab, `uploadInstructionsContent`, whose English holds a link (D-245); HVL's text, its too, holds none of
 *     `<`, `>`, `&`, `"`, `'` and `` ` ``: H5P's editor joins its texts into markup and into attributes in double
 *     quotation marks, and shows some as plain text, where an `&` entity would read as written; `'` and `` ` `` are
 *     refused as a margin (D-166).
 *   - HVL's text holds exactly the placeholders of its `en` (`:title`, `%lib`), each as often, so H5P fills them.
 *   - `programTexts` names only the four words of ./programTexts.ts, each `en` the code's own English (D-171); the
 *     same text rule holds, since the theme's scripts put these words into markup too.
 * Collaborators: ./editorTextsContent.ts, ./contentText.ts, ./textPlaceholders.ts, ./programTexts.ts.
 * Tests: apps/server/test/learningDesign/content/editorTextsContent.test.ts,
 *   apps/server/test/learningDesign/content/editorProgramTexts.test.ts
 */
import { z } from 'zod';
import { contentText } from './contentText.js';
import { checkSamePlaceholders } from './textPlaceholders.js';
import { H5P_TEXT_MAX_LENGTH, H5P_TEXTS_STATUSES } from './h5pTextsYaml.js';
import { PROGRAM_TEXT_KEYS, PROGRAM_TEXTS, type ProgramTextKey } from './programTexts.js';

/** The interface languages that have an editor-texts file. */
export const EDITOR_TEXT_LANGUAGES = ['nn', 'nb'] as const;

/** An interface language with an editor-texts file. */
export type EditorTextLanguage = (typeof EDITOR_TEXT_LANGUAGES)[number];

const CORE_KEY = /^[A-Za-z][A-Za-z0-9]*$/;
const UNSAFE_KEYS: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);

/** The one key whose English may hold markup: H5P links to H5P.org, and HVL's text names the help page instead. */
const LINKED_ENGLISH_KEY = 'uploadInstructionsContent';
const MARKUP_IN_ENGLISH = 'must not hold < or > (a text whose English holds markup is left to the editor)';

const anyEnglishText = contentText({ maxLength: H5P_TEXT_MAX_LENGTH });
const englishText = anyEnglishText.refine((text) => !/[<>]/.test(text), MARKUP_IN_ENGLISH);

// SECURITY: H5P's editor joins these texts into markup and into attributes in double quotation marks; ' and ` are
// refused as a margin, and & because some places show a text as plain text (D-166).
const ownText = contentText({ maxLength: H5P_TEXT_MAX_LENGTH }).refine(
  (text) => !/[<>&"'`]/.test(text),
  'must not hold < > & " \' or ` (write «» for quotation marks, ’ for an apostrophe and «og» for &)',
);

const coreKey = z
  .string()
  .regex(CORE_KEY, 'is not an editor text key (letters and digits)')
  .refine((key) => !UNSAFE_KEYS.has(key), 'is not an editor text key');

const entryOf = <L extends EditorTextLanguage>(language: L, english = englishText) =>
  z
    .strictObject({ en: english, [language]: ownText } as { en: typeof englishText } & Record<
      L,
      typeof ownText
    >)
    .superRefine((entry, context) => checkSamePlaceholders(entry, language, context));

/** The `core` group: every entry by the one rule, except that `LINKED_ENGLISH_KEY` may have markup in its `en`. */
const coreGroup = <L extends EditorTextLanguage>(language: L) =>
  z.record(coreKey, entryOf(language, anyEnglishText)).superRefine((core, context) => {
    for (const [key, entry] of Object.entries(core) as [string, { readonly en: string }][])
      if (key !== LINKED_ENGLISH_KEY && /[<>]/.test(entry.en))
        context.addIssue({ code: 'custom', path: [key, 'en'], message: MARKUP_IN_ENGLISH });
  });

/** The `programTexts` group: only the four words, each `en` the program code's English (D-171). */
const programTextsGroup = <L extends EditorTextLanguage>(language: L) =>
  z
    .strictObject(
      Object.fromEntries(PROGRAM_TEXT_KEYS.map((key) => [key, entryOf(language).optional()])) as Record<
        ProgramTextKey,
        z.ZodOptional<ReturnType<typeof entryOf<L>>>
      >,
    )
    .superRefine((group, context) => {
      for (const key of PROGRAM_TEXT_KEYS) {
        const english = PROGRAM_TEXTS[key].en;
        const entry = group[key] as { readonly en?: string } | undefined;
        if (entry && entry.en !== english)
          context.addIssue({
            code: 'custom',
            path: [key, 'en'],
            message: `is not the English H5P's program code writes: «${english}»`,
          });
      }
    });

/**
 * The schema of `editor-texts.<language>.yaml`.
 * @param language - `nn` or `nb`: the key of each entry's translated text.
 * @returns A strict schema of `{ status, core, programTexts? }`.
 * @spec H5P-008
 */
export const editorTextsSchema = <L extends EditorTextLanguage>(language: L) =>
  z.strictObject({
    status: z.enum(H5P_TEXTS_STATUSES),
    core: coreGroup(language),
    programTexts: programTextsGroup(language).optional(),
  });

/** One entry: the editor's English text and HVL's text under the file's language. */
export type EditorTextEntry = { readonly en: string } & Readonly<Partial<Record<EditorTextLanguage, string>>>;

/** A loaded editor-texts file. */
export interface EditorTextsFile {
  readonly status: (typeof H5P_TEXTS_STATUSES)[number];
  readonly core: Readonly<Record<string, EditorTextEntry>>;
  /** HVL's texts for words H5P writes in its program code (./programTexts.ts, D-171). */
  readonly programTexts?: Readonly<Partial<Record<ProgramTextKey, EditorTextEntry>>>;
}
