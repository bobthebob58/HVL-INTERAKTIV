/**
 * Test that the web app sets its large page headings in the display face (D-183): `h1` takes `font.display` (Georgia,
 * until HVL's profile office and ALU answer, Q35), in a normal weight as the owner's mock-ups do; every other heading
 * keeps the UI face of D-018.
 *
 * Spec: UD-002
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** globals.css without its comments, so a rule's selector is all that comes before its brace. */
const GLOBALS = readFileSync(
  join(import.meta.dirname, '..', '..', 'src', 'app', 'globals.css'),
  'utf8',
).replace(/\/\*[\s\S]*?\*\//g, '');
/** The body of the rule whose selector is exactly this one. */
const ruleFor = (selector: string): string =>
  [...GLOBALS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(([, prelude]) => prelude?.trim() === selector)?.[2] ??
  '';

describe('[UD-002] the large page headings', () => {
  it('[UD-002] h1 is set in the display face, in a normal weight', () => {
    // Act
    const h1 = ruleFor('h1');
    // Assert
    expect(h1).toMatch(/font-family:\s*var\(--hvl-font-display\)/);
    expect(h1).toMatch(/font-weight:\s*400/);
  });

  it('[UD-002] h2 and h3 keep the UI face', () => {
    // Act
    const shared = ruleFor('h1,\n  h2,\n  h3');
    // Assert
    expect(shared).toMatch(/font-family:\s*var\(--hvl-font-ui\)/);
  });
});
