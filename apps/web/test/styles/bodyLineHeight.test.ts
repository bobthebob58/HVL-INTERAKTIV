/**
 * Test that the web app's body text keeps a line height of at least 1.5 (WCAG 1.4.12, HVL's typography rule): the
 * `body` rule in globals.css takes the token `--hvl-line-height-body`, and no rule for `body`, `html`, `p` or `:root`
 * in globals.css or in a stylesheet it imports from the app sets `normal`, or a bare number, em or rem length or
 * percentage under 1.5. A length in px, a calculated value, the `font` shorthand, a rule for another selector, a
 * class and an inline style are not read here; those stay with review.
 *
 * Spec: UD-002
 */
import { describe, expect, it } from 'vitest';
import { GLOBALS, IMPORTED } from './appStylesheets';

/** The selectors whose line height is the body text's. */
const BODY_TEXT = new Set(['body', 'html', 'p', ':root']);

/** Whether a line-height value is below 1.5: `normal`, a bare number, an em or rem length, or a percentage. */
function isTooTight(value: string): boolean {
  const written = value.trim().replace(/\s*!important$/, '');
  // WHY: `normal` is the font's own line height, about 1.2 for the fonts the app uses.
  if (written.toLowerCase() === 'normal') return true;
  const match = /^(\d*\.?\d+)(em|rem|%)?$/.exec(written);
  if (!match) return false;
  const amount = Number(match[1]) / (match[2] === '%' ? 100 : 1);
  return amount < 1.5;
}

/** A stylesheet's innermost rules without its comments: each rule's selectors and its declarations. */
const rulesOf = (stylesheet: string): { selectors: string[]; body: string }[] =>
  [...stylesheet.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(
    ([, selector, body]) => ({
      selectors: (selector ?? '').split(',').map((part) => part.trim()),
      body: body ?? '',
    }),
  );

/** The body-text rules of a stylesheet that set a line height under 1.5, one line per rule. */
function tightRules(stylesheet: string): string[] {
  const faults: string[] = [];
  for (const rule of rulesOf(stylesheet).filter((r) => r.selectors.some((s) => BODY_TEXT.has(s)))) {
    for (const [, value] of rule.body.matchAll(/(?:^|;)\s*line-height\s*:\s*([^;]+)/g)) {
      if (isTooTight(value ?? ''))
        faults.push(`${rule.selectors.join(', ')} sets line-height ${value?.trim()}`);
    }
  }
  return faults;
}

/** What is wrong with a stylesheet's body line height, one line per fault; empty when it holds. */
function lineHeightFaults(stylesheet: string): string[] {
  const body = rulesOf(stylesheet).find(
    (rule) => rule.selectors.length === 1 && rule.selectors[0] === 'body',
  );
  const takesToken = /line-height\s*:\s*var\(--hvl-line-height-body\)/.test(body?.body ?? '');
  const missing = takesToken ? [] : ['the body rule does not take line-height: var(--hvl-line-height-body)'];
  return [...missing, ...tightRules(stylesheet)];
}

const SOUND = 'body { font-size: 1rem; line-height: var(--hvl-line-height-body); }';

describe('[UD-002] the body text line height', () => {
  it('[UD-002] globals.css sets the body line height from the token and nothing lowers it', () => {
    expect(lineHeightFaults(GLOBALS)).toEqual([]);
  });

  it('[UD-002] the check accepts a sound sample with tighter headings', () => {
    expect(lineHeightFaults(`@layer base { ${SOUND} h1, h2 { line-height: 1.25; } }`)).toEqual([]);
  });

  it('[UD-002] fails a body rule with a bare line height under 1.5', () => {
    expect(lineHeightFaults('body { line-height: 1.2; }')).toEqual([
      'the body rule does not take line-height: var(--hvl-line-height-body)',
      'body sets line-height 1.2',
    ]);
  });

  it.each([
    ['a later html rule', 'html { line-height: 1.4; }'],
    ['a p rule in em', 'p { line-height: 1.2em; }'],
    ['a :root rule in per cent', ':root { line-height: 120%; }'],
    ['a selector list with p', 'p, li { line-height: 1 !important; }'],
    ['a p rule set to normal', 'p { line-height: normal; }'],
  ])('[UD-002] fails %s under 1.5', (_label, tight) => {
    expect(lineHeightFaults(`${SOUND}\n${tight}`).join('\n')).toMatch(/sets line-height/);
  });

  it('[UD-002] no stylesheet that globals.css imports from the app lowers the body line height', () => {
    // Act
    const faults = IMPORTED.flatMap(({ file, css }) => tightRules(css).map((fault) => `${file}: ${fault}`));
    // Assert
    expect(IMPORTED.map(({ file }) => file)).toContain('components.css');
    expect(faults).toEqual([]);
  });

  it('[UD-002] the check of an imported stylesheet names a body-text rule under 1.5', () => {
    expect(tightRules('@layer components { p { line-height: 1.3; } .card { line-height: 1.2; } }')).toEqual([
      'p sets line-height 1.3',
    ]);
  });
});
