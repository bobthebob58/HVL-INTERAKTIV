/**
 * Test that the web app draws the two-tone focus ring from the focus tokens on every focused control, that no other
 * `:focus-visible` rule in globals.css takes it away again, and that it stays visible in forced colours (Windows high
 * contrast), where the browser drops the inner ring drawn as a box-shadow.
 *
 * Spec: UD-004, UD-012
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** globals.css as written; the checks below strip its comments themselves. */
const GLOBALS = readFileSync(join(import.meta.dirname, '..', '..', 'src', 'app', 'globals.css'), 'utf8');

const FORCED_COLOURS = '@media (forced-colors: active)';
/** Declarations that remove the ring: `box-shadow: none`, `outline: none`, `outline: 0`, `outline-style: none`. */
const RING_REMOVERS =
  /(?:^|;)\s*(?:box-shadow\s*:\s*none|outline\s*:\s*(?:none|0)|outline-style\s*:\s*none)\s*(?:!important\s*)?(?:;|$)/;

/** A rule with no block inside it: its selector and its declarations. */
interface Rule {
  selector: string;
  body: string;
}

/** Every innermost rule of a stylesheet, in source order. */
const rulesOf = (css: string): Rule[] =>
  [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
    selector: (selector ?? '').trim(),
    body: body ?? '',
  }));

/** The stylesheet split into the body of its forced-colours block (braces matched) and everything else. */
function splitForcedColours(css: string): { forced: string | null; rest: string } {
  const start = css.indexOf(FORCED_COLOURS);
  const open = start < 0 ? -1 : css.indexOf('{', start);
  if (open < 0) return { forced: null, rest: css };
  let depth = 0;
  for (let i = open; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    if (css[i] === '}') depth -= 1;
    if (depth === 0) return { forced: css.slice(open + 1, i), rest: css.slice(0, start) + css.slice(i + 1) };
  }
  return { forced: null, rest: css };
}

/** What is wrong with a stylesheet's focus ring, one line per fault; empty when the ring holds. */
function focusRingFaults(stylesheet: string): string[] {
  const css = stylesheet.replace(/\/\*[\s\S]*?\*\//g, '');
  const { forced, rest } = splitForcedColours(css);
  const faults: string[] = [];
  const focusRules = rulesOf(rest).filter((rule) => rule.selector.includes(':focus-visible'));
  const base = focusRules.find((rule) => rule.selector === ':focus-visible')?.body ?? '';
  for (const needed of [
    'outline: var(--hvl-focus-outline);',
    'outline-offset: var(--hvl-focus-offset);',
    'box-shadow: var(--hvl-focus-shadow);',
  ]) {
    if (!base.includes(needed)) faults.push(`:focus-visible lacks ${needed}`);
  }
  for (const rule of focusRules) {
    if (RING_REMOVERS.test(rule.body)) faults.push(`${rule.selector} removes the ring`);
  }
  const forcedRing = rulesOf(forced ?? '').some(
    (rule) => rule.selector.includes(':focus-visible') && /outline-width\s*:/.test(rule.body),
  );
  if (!forcedRing) faults.push('the forced-colours block does not widen the :focus-visible outline');
  return faults;
}

const RING =
  ':focus-visible { outline: var(--hvl-focus-outline); outline-offset: var(--hvl-focus-offset); box-shadow: var(--hvl-focus-shadow); }';
const FORCED = '@media (forced-colors: active) { :focus-visible { outline-width: 4px; } }';

describe('[UD-004] the focus ring', () => {
  it('[UD-004] globals.css draws the two-tone ring from the focus tokens and nothing removes it', () => {
    expect(focusRingFaults(GLOBALS)).toEqual([]);
  });

  it('[UD-004] the check accepts a sound sample stylesheet', () => {
    expect(focusRingFaults(`@layer base { ${RING} #main:focus { outline: none; } ${FORCED} }`)).toEqual([]);
  });

  it.each([
    ['box-shadow: none', 'button:focus-visible { box-shadow: none; }'],
    ['outline: none', 'a:focus-visible { color: inherit; outline: none; }'],
    ['outline: 0', '.card :focus-visible { outline: 0 }'],
    ['outline-style: none', 'input:focus-visible { outline-style: none !important; }'],
  ])('[UD-004] fails a later :focus-visible rule that sets %s', (_label, override) => {
    expect(focusRingFaults(`${RING}\n${FORCED}\n${override}`).join('\n')).toMatch(/removes the ring/);
  });
});

describe('[UD-012] the focus ring in forced colours', () => {
  it('[UD-012] fails an empty forced-colours block followed by an outline-width rule outside it', () => {
    // Arrange
    const css = `${RING}\n@media (forced-colors: active) {\n}\n:focus-visible { outline-width: 4px; }`;
    // Act
    const faults = focusRingFaults(css);
    // Assert
    expect(faults).toContain('the forced-colours block does not widen the :focus-visible outline');
  });

  it('[UD-012] fails a stylesheet with no forced-colours block', () => {
    expect(focusRingFaults(RING)).toContain(
      'the forced-colours block does not widen the :focus-visible outline',
    );
  });
});
