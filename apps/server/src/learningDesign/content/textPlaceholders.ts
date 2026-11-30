/**
 * textPlaceholders — the placeholders of an H5P text (`:title`, `%lib`, `@score`), which H5P fills in when it shows
 * the text, and the check that HVL's translation keeps exactly those of its English.
 *
 * Why: a translation that drops `@score` shows no score, and one that adds `:num` shows the placeholder itself; ALU
 *      edits the texts by hand, so the loader names the entry instead (D-166, D-168).
 * Spec: H5P-008
 * Invariants:
 *   - A placeholder is `:`, `%` or `@` followed by letters; `12:30` and `e.g.:` hold none.
 *   - The check compares the sorted lists, so each placeholder must occur as often as in the English, in any order.
 *   - A text that may span lines (a library string, D-171) holds as many line breaks as its English; there a «:» that
 *     starts a line is a textual editor's marker, not a placeholder.
 * Collaborators: ./editorTextsYaml.ts, ./h5pTextsYaml.ts, ./h5pServerTextsYaml.ts.
 * Tests: apps/server/test/learningDesign/content/h5pTextsGroups.test.ts,
 *   apps/server/test/learningDesign/content/editorTextsContent.test.ts
 */
import type { z } from 'zod';

const PLACEHOLDER = /[@:%][A-Za-z]+/g;

/**
 * The placeholders of a text.
 * @param text - An H5P text or its translation.
 * @returns The placeholders, sorted, each as often as it occurs.
 * @spec H5P-008
 */
export const placeholdersOf = (text: string): string[] => (text.match(PLACEHOLDER) ?? []).sort();

/**
 * Adds an issue at the translation when it does not hold its English text's placeholders, each as often.
 * @param entry - An entry `{ en, <language> }` that has passed its own schema.
 * @param language - The key of the translation, e.g. `nn`.
 * @param context - zod's refinement context, so the problem is named at the translation's line.
 * @spec H5P-008
 */
export function checkSamePlaceholders(
  entry: Readonly<Record<string, unknown>>,
  language: string,
  context: z.RefinementCtx,
): void {
  const text = (key: string) => (typeof entry[key] === 'string' ? (entry[key] as string) : '');
  const english = placeholdersOf(text('en')).join(' ');
  if (placeholdersOf(text(language)).join(' ') !== english)
    context.addIssue({
      code: 'custom',
      path: [language],
      message: `must hold the placeholders of en, each as often (${english || 'none'})`,
    });
}

/**
 * Checks a text that may span lines (a library string, D-171): as many line breaks as its English, and the same
 * placeholders.
 * @param entry - An entry `{ en, <language> }` that has passed its own schema.
 * @param language - The key of the translation, e.g. `nb`.
 * @param context - zod's refinement context, so the problem is named at the translation's line.
 * @spec H5P-008
 */
export function checkSameLines(
  entry: Readonly<Record<string, unknown>>,
  language: string,
  context: z.RefinementCtx,
): void {
  const text = (key: string) => (typeof entry[key] === 'string' ? (entry[key] as string) : '');
  const breaks = (key: string) => text(key).split('\n').length - 1;
  // WHY: in a textual editor's example a line that starts with «:» is a marker (`:Scandinavian city`).
  const unmarked = (key: string) => (breaks('en') ? text(key).replace(/^:/gm, '') : text(key));
  checkSamePlaceholders({ en: unmarked('en'), [language]: unmarked(language) }, language, context);
  if (breaks(language) !== breaks('en'))
    context.addIssue({
      code: 'custom',
      path: [language],
      message: `must hold as many line breaks as its en (${breaks('en')})`,
    });
}
