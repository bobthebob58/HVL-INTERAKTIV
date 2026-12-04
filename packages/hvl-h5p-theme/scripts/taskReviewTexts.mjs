/**
 * taskReviewTexts — the part of dist/hvl-feedback-prefixes.css that serves the list «Ting å sjå på att» under an
 * activity (D-200): its four texts as custom properties per language, the box's look, and the hidden style of the
 * status region that says when the list appears.
 *
 * Why: PROD-019 lists the tasks a student did not get quite right when an activity ends. ../src/taskReview.js builds
 *      the list in the player document; its words are i18n keys (src/locales, `taskReview`), and the script reads
 *      them from the box's custom properties, so the generated `:lang()` rules give the words of the interface
 *      language the box is marked with (UD-010), as the editor's message prefix does (./editorErrorPrefix.mjs).
 * Spec: PROD-019, UD-010, UD-002, UD-003
 * Invariants:
 *   - Each locale has all four texts, none empty, none with a quote, a backslash or a line break (safe inside CSS
 *     strings).
 *   - Colours, font and line height come from the design tokens (D-017); the edge and the list's indent follow the
 *     writing direction (`inline-start`); text is left-aligned in a left-to-right language, never justified.
 *   - The box with `hidden` takes no room; the status region takes none either and stays readable to screen readers.
 * Collaborators: ./buildFeedbackPrefixes.mjs (writes the stylesheet), ./feedbackTargetList.mjs (the CSS-string check),
 *   ../src/locales/*.json, ../src/taskReview.js.
 * Tests: packages/hvl-h5p-theme/test/taskReviewCss.test.ts
 */
import { UNSAFE_IN_CSS_STRING } from './feedbackTargetList.mjs';

/** Locale key → custom property, in output order. */
const TEXTS = Object.freeze([
  ['heading', '--hvl-review-heading'],
  ['intro', '--hvl-review-intro'],
  ['allRight', '--hvl-review-all-right'],
  ['listShown', '--hvl-review-list-shown'],
]);

/**
 * The custom properties of one locale's texts for the list.
 * @param {{taskReview?: Record<string, unknown>}} messages - The locale file's content.
 * @param {string} locale - The locale, for the error message.
 * @returns {string[]} The four declarations.
 * @throws {Error} When a text is missing, empty or unsafe in a CSS string.
 */
export function taskReviewDeclarations(messages, locale) {
  return TEXTS.map(([key, property]) => {
    const text = messages?.taskReview?.[key];
    if (typeof text !== 'string' || text.trim() === '') {
      throw new Error(`the ${locale} locale needs a text at taskReview.${key}`);
    }
    if (UNSAFE_IN_CSS_STRING.test(text)) {
      throw new Error(`a text may not contain quotes or backslashes: taskReview.${key} in ${locale}`);
    }
    // WHY: a line break ends a CSS string early; the browser then drops the declaration and the list shows nothing.
    if (/[\n\r\f]/.test(text)) {
      throw new Error(`a text may not contain a line break: taskReview.${key} in ${locale}`);
    }
    return `${property}: '${text}';`;
  });
}

const rule = (selector, lines) => [`${selector} {`, ...lines.map((l) => `  ${l}`), '}'].join('\n');

/**
 * The rules of the list's box and of its status region.
 * @returns {string} The CSS rules, separated by blank lines.
 */
export function taskReviewRule() {
  return [
    rule('.hvl-review', [
      'margin: 1.5rem 0 0.75rem;',
      'padding: 1rem 1.25rem;',
      'border: 1px solid var(--hvl-brand-blue-grey);',
      'border-inline-start: 0.5rem solid var(--hvl-primary-dark);',
      'border-radius: var(--hvl-radius-card);',
      'background: var(--hvl-surface);',
      'color: var(--hvl-ink);',
      'font-family: var(--hvl-font-ui);',
      'font-size: 1rem;',
      'line-height: var(--hvl-line-height-h5p);',
      'text-align: start;',
      'overflow-wrap: break-word;',
    ]),
    rule('.hvl-review[hidden]', ['display: none;']),
    rule('.hvl-review h2', [
      'display: flex;',
      'gap: 0.5rem;',
      'align-items: center;',
      'margin: 0 0 0.25rem;',
      'font-family: inherit;',
      'font-size: 1.125rem;',
      'font-weight: bold;',
      'line-height: inherit;',
      'color: var(--hvl-primary-dark);',
    ]),
    rule('.hvl-review svg', ['flex: none;', 'width: 1.25rem;', 'height: 1.25rem;']),
    rule('.hvl-review p', ['margin: 0;']),
    rule('.hvl-review ul', ['margin: 0.5rem 0 0;', 'padding-inline-start: 1.5rem;']),
    rule('.hvl-review li', ['margin: 0.25rem 0;']),
    // A11Y: the region is read by screen readers and takes no room on screen.
    rule('.hvl-review-announcer', [
      'position: absolute;',
      'width: 1px;',
      'height: 1px;',
      'overflow: hidden;',
      'clip-path: inset(50%);',
      'white-space: nowrap;',
    ]),
  ].join('\n\n');
}
