/**
 * Test that the web app draws the two-tone focus ring from the focus tokens on every focused control, that no
 * `:focus-visible` rule in globals.css or in a stylesheet it imports from the app takes it away again, and that it
 * stays visible in forced colours (Windows high contrast), where the browser drops the inner ring drawn as a
 * box-shadow. A ring taken away by a class or an inline style on one element is not read here.
 *
 * Spec: UD-004, UD-012
 */
import { describe, expect, it } from 'vitest';
import { GLOBALS, IMPORTED } from './appStylesheets';

const FORCED_COLOURS = '@media (forced-colors: active)';
/** Declarations that remove the ring: no shadow, no outline, an outline of no width or of no colour. */
const RING_REMOVERS = new RegExp(
  '(?:^|;)\\s*(?:box-shadow\\s*:\\s*(?:none|unset|initial)|outline\\s*:\\s*(?:none|0(?:px)?|unset|initial)' +
    '|outline-style\\s*:\\s*none|outline-width\\s*:\\s*0(?:px)?|outline-color\\s*:\\s*transparent)' +
    '\\s*(?:!important\\s*)?(?:;|$)',
);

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

/** The `:focus-visible` rules of a stylesheet that remove the ring, however deep they are nested. */
function ringRemovals(stylesheet: string): string[] {
  return rulesOf(stylesheet.replace(/\/\*[\s\S]*?\*\//g, ''))
    .filter((rule) => rule.selector.includes(':focus-visible') && RING_REMOVERS.test(rule.body))
    .map((rule) => `${rule.selector} removes the ring`);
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
  faults.push(...ringRemovals(css));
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
    ['outline-width: 0', 'a:focus-visible { outline-width: 0; }'],
    ['outline: 0px', 'a:focus-visible { outline: 0px; }'],
    ['outline-color: transparent', 'a:focus-visible { outline-color: transparent; }'],
    ['box-shadow: unset', 'a:focus-visible { box-shadow: unset; }'],
    ['outline: initial', 'a:focus-visible { outline: initial; }'],
    [
      'outline: none in forced colours',
      '@media (forced-colors: active) { a:focus-visible { outline: none; } }',
    ],
  ])('[UD-004] fails a later :focus-visible rule that sets %s', (_label, override) => {
    expect(focusRingFaults(`${RING}\n${FORCED}\n${override}`).join('\n')).toMatch(/removes the ring/);
  });

  it('[UD-004] no stylesheet that globals.css imports from the app removes the ring', () => {
    // Act
    const faults = IMPORTED.flatMap(({ file, css }) => ringRemovals(css).map((fault) => `${file}: ${fault}`));
    // Assert
    expect(IMPORTED.map(({ file }) => file)).toContain('warmLook.css');
    expect(faults).toEqual([]);
  });

  it('[UD-004] the check of an imported stylesheet names a rule that removes the ring', () => {
    const css =
      '@layer components { @media (forced-colors: none) { .pill:focus-visible { outline: none; } } }';
    expect(ringRemovals(css)).toEqual(['.pill:focus-visible removes the ring']);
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
