/**
 * Tests the part of the generated stylesheet that serves the line under a video in a «Kolonne» (D-243): its text in
 * each language, its look (HVL's colours from the design tokens, a real edge, a line height of at least 1.5, no
 * motion), and the build's refusal of a text that lacks the place of a name or is unsafe in a CSS string.
 *
 * Spec: PROD-020, UD-002, UD-010, UD-012
 */
import { describe, expect, it } from 'vitest';
import { prefixCss, readInputs } from '../scripts/buildFeedbackPrefixes.mjs';

const css = prefixCss(readInputs());

/** The declarations of the rule whose selector is exactly `selector`. */
const ruleOf = (selector: string): string[] =>
  (css.split(`\n${selector} {\n`)[1] ?? '')
    .split('\n}')[0]!
    .split('\n')
    .map((line) => line.trim());

describe('[UD-010] the text of the line, per language (D-243)', () => {
  it.each([
    ['nn', ':lang(nn)'],
    ['nb', ':lang(no)'],
    ['en', ':lang(en)'],
  ] as const)(
    '[UD-010] carries the %s locale’s text, with the places of the two names',
    (locale, selector) => {
      // Arrange
      const text = readInputs().locales[locale]?.sendAnswers?.line ?? 'missing';
      // Assert
      expect(text).toMatch(/\{button\}.*\{star\}/);
      expect(ruleOf(selector)).toContain(`--hvl-send-answers-line: '${text}';`);
    },
  );

  it.each([
    ['missing', undefined, /nb locale needs a text/],
    ['empty', ' ', /nb locale needs a text/],
    ['without the button’s name', 'Husk å sende inn svarene bak {star}.', /\{button\} once/],
    ['with the button’s name twice', 'Husk {button} bak {star}, altså {button}.', /\{button\} once/],
    ['without the star’s name', 'Husk {button} bak stjernen.', /\{star\} once/],
    ['with the star’s name twice', 'Husk {button} bak {star}, altså {star}.', /\{star\} once/],
    ['with a quote', "Husk '{button}' bak {star}.", /quotes/],
    ['with a backslash', 'Husk \\{button} bak {star}.', /quotes/],
    ['with a line break', 'Husk\n{button} bak {star}.', /line breaks/],
  ])('[UD-010] the build refuses a text that is %s', (_what, line, message) => {
    // Arrange
    const inputs = readInputs();
    Object.assign(inputs.locales.nb!, { sendAnswers: line === undefined ? undefined : { line } });
    // Assert
    expect(() => prefixCss(inputs)).toThrow(message);
  });
});

describe('[UD-002] the look of the line (D-243)', () => {
  it('[UD-002][UD-012] it uses HVL’s colours, a real edge where the text starts, and a line height of 1.5 or more', () => {
    // Act
    const line = ruleOf('.hvl-send-answers');
    // Assert
    expect(line).toEqual(
      expect.arrayContaining([
        'border-inline-start: 0.25rem solid var(--hvl-brand-blue-grey);',
        'background: var(--hvl-surface);',
        'color: var(--hvl-ink);',
        'font-family: var(--hvl-font-ui);',
        'line-height: var(--hvl-line-height-h5p);',
        'text-align: start;',
      ]),
    );
    expect(line.join(' ')).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|left|right|animation|transition/i);
    expect(ruleOf('.hvl-send-answers p')).toContain('overflow-wrap: anywhere;');
    expect(ruleOf('.hvl-send-answers p span'), 'a name keeps its writing direction to itself').toEqual([
      'unicode-bidi: isolate;',
    ]);
  });
});
