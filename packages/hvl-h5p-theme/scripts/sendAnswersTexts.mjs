/**
 * sendAnswersTexts — the part of dist/hvl-feedback-prefixes.css that serves the line under a video a «Kolonne» waits
 * for (D-243): its text as a custom property per language, and its look.
 *
 * Why: PROD-020 tells a learner that the activity is not finished before the video's answers are sent in.
 *      ../src/sendAnswersLine.js draws the line; its words are an i18n key (src/locales, `sendAnswers`), so the
 *      generated `:lang()` rules give them in the interface language (UD-010), as for «Ting å sjå på att»
 *      (./taskReviewTexts.mjs).
 * Spec: PROD-020, UD-010, UD-002, UD-012
 * Invariants:
 *   - Each locale has the text, with the places of two names exactly once: `{button}`, the button that sends the
 *     answers in, and `{star}`, the star it is behind. The names come from the video, so they are never part of the
 *     stylesheet.
 *   - A11Y: the star is named in words too, since a learner who cannot see its shape finds it by its name only
 *     (WCAG 2.2, 1.3.3 Sensory Characteristics).
 *   - The text has no quote, backslash or line break (safe inside a CSS string).
 *   - Colours, font and line height come from the design tokens (D-017); the edge follows the writing direction
 *     (`inline-start`) and is a real border, so it shows in forced colours. No motion.
 * Collaborators: ./buildFeedbackPrefixes.mjs (writes the stylesheet), ./feedbackTargetList.mjs (the CSS-string check),
 *   ../src/locales/*.json, ../src/sendAnswersLine.js.
 * Tests: packages/hvl-h5p-theme/test/sendAnswersCss.test.ts
 */
import { UNSAFE_IN_CSS_STRING } from './feedbackTargetList.mjs';

/** Where the names of the button and of the star go in the text. */
const NAMES = ['{button}', '{star}'];

/**
 * The custom property of one locale's text for the line.
 * @param {{sendAnswers?: Record<string, unknown>}} messages - The locale file's content.
 * @param {string} locale - The locale, for the error message.
 * @returns {string[]} The one declaration.
 * @throws {Error} When the text is missing, does not hold `{button}` and `{star}` once each, or is unsafe in a CSS string.
 */
export function sendAnswersDeclarations(messages, locale) {
  const text = messages?.sendAnswers?.line;
  if (typeof text !== 'string' || text.trim() === '') {
    throw new Error(`the ${locale} locale needs a text at sendAnswers.line`);
  }
  for (const name of NAMES) {
    if (text.split(name).length !== 2)
      throw new Error(`the text needs the name ${name} once: sendAnswers.line in ${locale}`);
  }
  // WHY: a line break ends a CSS string early; the browser then drops the declaration and no line shows.
  if (UNSAFE_IN_CSS_STRING.test(text) || /[\n\r\f]/.test(text)) {
    throw new Error(
      `a text may not contain quotes, backslashes or line breaks: sendAnswers.line in ${locale}`,
    );
  }
  return [`--hvl-send-answers-line: '${text}';`];
}

const rule = (selector, lines) => [`${selector} {`, ...lines.map((l) => `  ${l}`), '}'].join('\n');

/**
 * The rules of the line.
 * @returns {string} The CSS rules, separated by blank lines.
 */
export function sendAnswersRule() {
  return [
    rule('.hvl-send-answers', [
      'display: flex;',
      'gap: var(--hvl-space-s);',
      'align-items: flex-start;',
      'margin: var(--hvl-space-s) 0;',
      'padding: var(--hvl-space-s) var(--hvl-space-m);',
      'border-inline-start: 0.25rem solid var(--hvl-brand-blue-grey);',
      'background: var(--hvl-surface);',
      'color: var(--hvl-ink);',
      'font-family: var(--hvl-font-ui);',
      'font-size: 1rem;',
      'line-height: var(--hvl-line-height-h5p);',
      'text-align: start;',
    ]),
    // WHY: the icon is as high as the first line of text is, and keeps its size beside a long text.
    rule('.hvl-send-answers svg', [
      'flex: none;',
      'width: 1.25rem;',
      'height: 1.25rem;',
      'margin-block-start: 0.15rem;',
    ]),
    // WHY: a button's name can be one long word; `min-width: 0` lets it break instead of widening the page.
    rule('.hvl-send-answers p', ['min-width: 0;', 'margin: 0;', 'overflow-wrap: anywhere;']),
    // WHY: a character in a name that sets the writing direction must not turn the sentence around the name.
    rule('.hvl-send-answers p span', ['unicode-bidi: isolate;']),
  ].join('\n\n');
}
