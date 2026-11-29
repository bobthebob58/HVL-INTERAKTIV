/**
 * editorErrorPrefix — the part of dist/hvl-feedback-prefixes.css that puts «✗ Feil:» («✗ Error:» in en) in front of
 * each message of H5P's editor: the custom properties per language and the rule that draws them.
 *
 * Why: H5P's editor shows what is wrong with a field as red text only, in the field's `.h5p-errors` box (D-158).
 *      HVL's rule (UD-003, UD-013) wants an icon and a text prefix as well. The box's `lang` is the interface language
 *      (../src/editorErrors.js), so the generated `:lang()` rules pick the prefix of the language the message is in.
 * Spec: UD-013, UD-003, UD-010
 * Invariants:
 *   - The prefix is the locale's `editor.errorPrefix`: ✗, a space, then the label; nothing else is drawn.
 *   - Generated content only: H5P reads the box's children and HTML to decide that a field is valid, and
 *     `::before` changes neither (D-158).
 *   - The alternative text is the label, so a screen reader reads «Feil:» and not the icon.
 *   - Texts contain no quote or backslash, so they are safe inside CSS strings.
 * Collaborators: ./buildFeedbackPrefixes.mjs (writes the stylesheet), ./feedbackTargetList.mjs (the CSS-string check),
 *   ../src/locales/*.json, ../src/editorErrors.js.
 * Tests: packages/hvl-h5p-theme/test/editorErrorPrefixCss.test.ts
 */
import { UNSAFE_IN_CSS_STRING } from './feedbackTargetList.mjs';

/** Where H5P's editor writes a message: a paragraph in the box, or (the library selector) the box's own text. */
export const EDITOR_ERROR_SELECTORS = Object.freeze([
  '.h5p-errors > p::before',
  '.h5p-errors:not(:empty):not(:has(> *))::before',
]);

const ICON = '✗ ';

/**
 * The custom properties of one locale's editor prefix.
 * @param {{editor?: {errorPrefix?: unknown}}} messages - The locale file's content.
 * @param {string} locale - The locale, for the error message.
 * @returns {string[]} The two declarations.
 * @throws {Error} When the prefix is missing, does not start with ✗ and a label, or is unsafe in a CSS string.
 */
export function editorErrorDeclarations(messages, locale) {
  const prefix = messages?.editor?.errorPrefix;
  if (typeof prefix !== 'string' || !prefix.startsWith(ICON) || prefix.trim().length <= ICON.length - 1) {
    throw new Error(
      `the ${locale} editor error prefix must start with "${ICON}" and a label: ${String(prefix)}`,
    );
  }
  if (UNSAFE_IN_CSS_STRING.test(prefix))
    throw new Error(`a prefix may not contain quotes or backslashes: ${prefix}`);
  const label = prefix.slice(ICON.length).trim();
  return [`--hvl-editor-error-prefix: '${prefix}';`, `--hvl-editor-error-label: '${label}';`];
}

/**
 * The rule that draws the prefix in front of each editor message.
 * @returns {string} The CSS rule.
 */
export function editorErrorRule() {
  return [
    `${EDITOR_ERROR_SELECTORS.join(',\n')} {`,
    // A11Y: the alternative text is the label without the icon (D-158).
    '  content: var(--hvl-editor-error-prefix) / var(--hvl-editor-error-label);',
    '  display: inline-block;',
    '  margin-inline-end: 0.25em;',
    '  font-weight: bold;',
    '  white-space: nowrap;',
    '}',
  ].join('\n');
}
