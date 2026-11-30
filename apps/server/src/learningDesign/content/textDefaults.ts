/**
 * textDefaults — tells a default text a learner reads from a setting that also has a default (D-169).
 *
 * Why: a field's `default` is what a new activity starts with. HVL's files give Nynorsk and Bokmål for the defaults a
 *      learner reads («Check», «Show solution»). A dropdown choice, a colour, a number or a lone placeholder is a
 *      setting: «auto» or «#000000» translated would change or break the activity, so the overlay never touches one.
 * Spec: H5P-008
 * Invariants:
 *   - A text default is the default of a `text` or `textarea` field that is not a colour picker or a language code
 *     (`srcLang`), and its English is words: not a colour (`#fff`, `rgb(…)`), not a lone placeholder
 *     (`@currentpageurl`) and not without letters.
 * Collaborators: ./h5pTextsLibraryChecks.ts (refuses a translated default that is a setting),
 *   apps/server/test/learningDesign/content/h5pTextsReach.ts (counts only text defaults).
 * Tests: apps/server/test/learningDesign/content/h5pTextsLibraryChecks.test.ts
 */

const SETTING = /^(#[0-9a-f]{3,8}|rgba?\(.*\)|[@:%][A-Za-z]+|[^A-Za-zÆØÅæøå]*)$/i;
// WHY: a text track's language is a code (`en`), which the player matches; it is a setting, not a word.
const SETTING_FIELDS: ReadonlySet<unknown> = new Set(['srcLang']);

/**
 * Tells whether a field's default is a text a learner reads, not a setting.
 * @param field - The field's semantics (its `type`, `widget` and `name`).
 * @param english - The field's English default, trimmed.
 * @returns True for words in a text field; false for a choice, a colour, a number or a lone placeholder.
 * @spec H5P-008
 */
export function isTextDefault(
  field: { readonly type?: unknown; readonly widget?: unknown; readonly name?: unknown },
  english: string,
): boolean {
  const textField = field.type === 'text' || field.type === 'textarea';
  return (
    textField && field.widget !== 'colorSelector' && !SETTING_FIELDS.has(field.name) && !SETTING.test(english)
  );
}
