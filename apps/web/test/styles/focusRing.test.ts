/**
 * Test that the web app draws the two-tone focus ring from the focus tokens on every focused control, and keeps it
 * visible in forced colours (Windows high contrast), where the browser drops the inner ring drawn as a box-shadow.
 *
 * Spec: UD-004, UD-012
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** globals.css without its comments, so a rule's selector is all that comes before its brace. */
const GLOBALS = readFileSync(
  join(import.meta.dirname, '..', '..', 'src', 'app', 'globals.css'),
  'utf8',
).replace(/\/\*[\s\S]*?\*\//g, '');

describe('[UD-004] the focus ring', () => {
  it('[UD-004] the :focus-visible rule draws the two-tone ring from the focus tokens', () => {
    // Act
    // WHY: the first :focus-visible rule is the one outside any media query; the forced-colours one follows it.
    const focus =
      [...GLOBALS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(
        ([, prelude]) => prelude?.trim() === ':focus-visible',
      )?.[2] ?? '';
    // Assert
    expect(focus).toContain('outline: var(--hvl-focus-outline);');
    expect(focus).toContain('outline-offset: var(--hvl-focus-offset);');
    expect(focus).toContain('box-shadow: var(--hvl-focus-shadow);');
  });

  it('[UD-012] keeps the focus ring visible in forced colours, where the inner ring is dropped', () => {
    expect(GLOBALS).toMatch(
      /@media \(forced-colors: active\) \{[\s\S]*?:focus-visible \{[\s\S]*?outline-width:/,
    );
  });
});
