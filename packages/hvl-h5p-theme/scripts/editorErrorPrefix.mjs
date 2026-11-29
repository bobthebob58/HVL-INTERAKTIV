/**
 * editorErrorPrefix — the part of dist/hvl-feedback-prefixes.css that puts «✗ Feil:» («✗ Error:» in en) in
 * front of each message of H5P's editor: the custom properties per language, one rule per place a message is
 * written, and the hidden style of the status region that says new messages.
 *
 * Why: H5P's editor shows what is wrong with a field as red text only (D-158): in the field's `.h5p-errors` box, as
 *      a paragraph (or, in the library selector, as the box's own text), in `.libwrap.errors` when a content type
 *      cannot be loaded, and in InteractiveVideo's `.h5peditor-conflicting-time-msg`. HVL's rule (UD-003, UD-013)
 *      wants an icon and a text prefix as well. The box's `lang` is the interface language (../src/editorErrors.js),
 *      so the generated `:lang()` rules pick the prefix of the language the message is in.
 * Spec: UD-013, UD-003, UD-010
 * Invariants:
 *   - The prefix is the locale's `editor.errorPrefix`: ✗, a space, then the label; nothing else is drawn.
 *   - Generated content only: H5P reads the box's children and HTML to decide that a field is valid, and
 *     `::before` changes neither (D-158).
 *   - The alternative text is the label, so a screen reader reads «Feil:» and not the icon.
 *   - One rule per selector: an engine that cannot read one selector (`:has()`) still draws the others.
 *   - Texts contain no quote or backslash, so they are safe inside CSS strings.
 * Collaborators: ./buildFeedbackPrefixes.mjs (writes the stylesheet), ./feedbackTargetList.mjs (the CSS-string check),
 *   ../src/locales/*.json, ../src/editorErrors.js.
 * Tests: packages/hvl-h5p-theme/test/editorErrorPrefixCss.test.ts
 */
import { UNSAFE_IN_CSS_STRING } from './feedbackTargetList.mjs';

/** Where H5P's editor writes a message, each drawn by a rule of its own. */
export const EDITOR_ERROR_SELECTORS = Object.freeze([
  '.h5p-errors > p::before',
  '.h5p-errors:not(:empty):not(:has(> *))::before',
  '.libwrap.errors > p::before',
  '.h5peditor-conflicting-time-msg::before',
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
 * The rules that draw the prefix in front of each editor message, and the hidden style of the status region.
 * @returns {string} The CSS rules, separated by blank lines.
 */
export function editorErrorRule() {
  const prefix = (selector) =>
    [
      `${selector} {`,
      // A11Y: the alternative text is the label without the icon (D-158).
      '  content: var(--hvl-editor-error-prefix) / var(--hvl-editor-error-label);',
      '  display: inline-block;',
      '  margin-inline-end: 0.25em;',
      '  font-weight: bold;',
      '  white-space: nowrap;',
      '}',
    ].join('\n');
  // A11Y: the region is read by screen readers and takes no room on screen.
  const announcer = [
    '.hvl-editor-announcer {',
    '  position: absolute;',
    '  width: 1px;',
    '  height: 1px;',
    '  overflow: hidden;',
    '  clip-path: inset(50%);',
    '  white-space: nowrap;',
    '}',
  ].join('\n');
  return [...EDITOR_ERROR_SELECTORS.map(prefix), announcer].join('\n\n');
}
