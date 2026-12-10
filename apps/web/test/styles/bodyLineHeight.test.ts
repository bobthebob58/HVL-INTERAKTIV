/**
 * Test that the web app's body text keeps a line height of at least 1.5 (WCAG 1.4.12, HVL's typography rule): the
 * `body` rule in globals.css takes the token `--hvl-line-height-body`, and no rule for `body`, `html`, `p` or `:root`
 * sets a smaller bare number, em or rem length, or percentage.
 *
 * Spec: UD-002
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** globals.css as written; the check strips its comments itself. */
const GLOBALS = readFileSync(join(import.meta.dirname, '..', '..', 'src', 'app', 'globals.css'), 'utf8');

/** The selectors whose line height is the body text's. */
const BODY_TEXT = new Set(['body', 'html', 'p', ':root']);

/** Whether a line-height value is below 1.5: a bare number, an em or rem length, or a percentage under 150 %. */
function isTooTight(value: string): boolean {
  const match = /^(\d*\.?\d+)(em|rem|%)?$/.exec(value.trim().replace(/\s*!important$/, ''));
  if (!match) return false;
  const amount = Number(match[1]) / (match[2] === '%' ? 100 : 1);
  return amount < 1.5;
}

/** What is wrong with a stylesheet's body line height, one line per fault; empty when it holds. */
function lineHeightFaults(stylesheet: string): string[] {
  const css = stylesheet.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
    selectors: (selector ?? '').split(',').map((part) => part.trim()),
    body: body ?? '',
  }));
  const faults: string[] = [];
  const body = rules.find((rule) => rule.selectors.length === 1 && rule.selectors[0] === 'body');
  if (!/line-height\s*:\s*var\(--hvl-line-height-body\)/.test(body?.body ?? '')) {
    faults.push('the body rule does not take line-height: var(--hvl-line-height-body)');
  }
  for (const rule of rules.filter((r) => r.selectors.some((s) => BODY_TEXT.has(s)))) {
    for (const [, value] of rule.body.matchAll(/(?:^|;)\s*line-height\s*:\s*([^;]+)/g)) {
      if (isTooTight(value ?? ''))
        faults.push(`${rule.selectors.join(', ')} sets line-height ${value?.trim()}`);
    }
  }
  return faults;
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
  ])('[UD-002] fails %s under 1.5', (_label, tight) => {
    expect(lineHeightFaults(`${SOUND}\n${tight}`).join('\n')).toMatch(/sets line-height/);
  });
});
