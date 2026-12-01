/**
 * Tests of the dark design tokens (D-176): every colour has a valid dark form or follows one, every pairing the web
 * app draws in dark mode meets its WCAG minimum, the focus ring keeps its two colours in both modes, and the dark
 * file applies to the screen only, never under forced colours, never to H5P's frames.
 *
 * Spec: UD-001, UD-003, UD-004, UD-011, UD-012
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio, MINIMUM_RATIO } from '../scripts/contrast.mjs';
import { darkHex, darkPairingHex, darkProperties } from '../scripts/darkTokens.mjs';
import { generateAll } from '../scripts/tokenCss.mjs';
import { colourHex, readTokens } from '../scripts/tokenModel.mjs';

type Side = string | { mix: [string, number, string] };
interface Pairing {
  fg: Side;
  bg: Side;
  use: keyof typeof MINIMUM_RATIO;
  ratio: number;
  where: string;
}
interface Colour {
  value?: string;
  ref?: string;
  dark?: { value?: string; ref?: string; hvlName?: string };
}

const tokens = readTokens() as { color: Record<string, Colour>; darkPairings: Pairing[] };
const darkRatio = (fg: Side, bg: Side) =>
  contrastRatio(darkPairingHex(tokens, fg), darkPairingHex(tokens, bg));
const nameOf = (side: Side) => (typeof side === 'string' ? side : `mix(${side.mix.join(' ')})`);
const css = generateAll(tokens);
/** A copy of tokens.json with one colour token replaced. */
const withColour = (name: string, colour: Colour) => ({
  ...tokens,
  color: { ...tokens.color, [name]: colour },
});

describe('[UD-001] the dark forms of the colour tokens', () => {
  it('[UD-001] every dark form is a #RRGGBB value or a known token, and names its source', () => {
    // Act
    const forms = Object.entries(tokens.color).filter(([, token]) => token.dark !== undefined);
    // Assert
    expect(forms.length).toBeGreaterThan(10);
    for (const [name, token] of forms) {
      expect(token.dark?.hvlName, name).toBeTruthy();
      expect(darkHex(tokens, name)).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });

  it('[UD-001] a token without a dark form keeps its value, and a reference follows its target', () => {
    // Act and assert
    expect(darkHex(tokens, 'brand-orange')).toBe(colourHex(tokens, 'brand-orange'));
    expect(darkHex(tokens, 'feedback-info-fg')).toBe(darkHex(tokens, 'primary-dark'));
    expect(darkHex(tokens, 'primary-dark')).not.toBe(colourHex(tokens, 'primary-dark'));
  });

  it('[UD-001] a malformed dark form is refused', () => {
    // Act and assert
    expect(() =>
      darkProperties(withColour('ink', { value: '#111111', dark: { value: '#FFF', hvlName: 'x' } })),
    ).toThrow(/#RRGGBB/);
    expect(() =>
      darkProperties(withColour('ink', { value: '#111111', dark: { ref: 'nope', hvlName: 'x' } })),
    ).toThrow(/unknown colour token/);
    expect(() => darkProperties(withColour('ink', { value: '#111111', dark: { value: '#FFFFFF' } }))).toThrow(
      /source/,
    );
  });
});

describe('[UD-001] the dark pairings', () => {
  const pairs = tokens.darkPairings.map((p) => [`${nameOf(p.fg)} on ${nameOf(p.bg)} (${p.use})`, p] as const);

  it.each(pairs)('[UD-001] in dark mode %s meets its WCAG minimum', (_label, pairing) => {
    expect(darkRatio(pairing.fg, pairing.bg)).toBeGreaterThanOrEqual(MINIMUM_RATIO[pairing.use]);
  });

  it.each(pairs)('[UD-001] in dark mode %s still has the ratio tokens.json documents', (_label, pairing) => {
    expect(darkRatio(pairing.fg, pairing.bg).toFixed(2)).toBe(pairing.ratio.toFixed(2));
  });

  it('[UD-003] the dark feedback text colours are AAA on their own backgrounds', () => {
    expect(darkRatio('feedback-correct-fg', 'feedback-correct-bg')).toBeGreaterThanOrEqual(7);
    expect(darkRatio('feedback-incorrect-fg', 'feedback-incorrect-bg')).toBeGreaterThanOrEqual(7);
    expect(darkRatio('feedback-info-fg', 'feedback-info-bg')).toBeGreaterThanOrEqual(7);
  });
});

describe('[UD-004] the focus ring in dark mode', () => {
  it('[UD-004] keeps Mørk blå 2 and white (D-007), with the white ring outside', () => {
    // Act
    const light = [colourHex(tokens, 'focus-outer'), colourHex(tokens, 'focus-inner')];
    const dark = [darkHex(tokens, 'focus-outer'), darkHex(tokens, 'focus-inner')];
    // Assert
    expect(light.map((hex) => hex.toUpperCase())).toEqual(['#004357', '#FFFFFF']);
    expect(dark.map((hex) => hex.toUpperCase())).toEqual(['#FFFFFF', '#004357']);
  });

  it('[UD-004] passes 3 : 1 on every dark surface it can sit on and against dark mode’s light fills', () => {
    for (const bg of ['surface', 'surface-alt', 'band', 'header-bg']) {
      expect(darkRatio('focus-outer', bg), bg).toBeGreaterThanOrEqual(MINIMUM_RATIO['non-text']);
    }
    for (const fill of ['primary-dark', 'ink']) {
      expect(darkRatio('focus-inner', fill), fill).toBeGreaterThanOrEqual(MINIMUM_RATIO['non-text']);
    }
  });
});

describe('[UD-012] the generated dark file', () => {
  const dark = css['tokens-dark.css'] ?? '';
  const QUERY = '@media screen and (prefers-color-scheme: dark) and (forced-colors: none)';

  it('[UD-012] sets the dark forms for the screen only, never under forced colours', () => {
    // Act
    const inside = dark.split(QUERY)[1] ?? '';
    const outside = dark.split(QUERY)[0] ?? '';
    // Assert
    expect(dark.split(QUERY)).toHaveLength(2);
    expect(inside).toContain('--hvl-primary-dark: #c9d5da;');
    expect(outside).not.toMatch(/--hvl-[\w-]+:/);
    expect(darkProperties(tokens).every(({ name }) => inside.includes(`${name}:`))).toBe(true);
  });

  it('[UD-001] declares both schemes on the root, and the light one for print', () => {
    expect(dark).toMatch(/:root \{\n {2}color-scheme: light dark;\n\}/);
    expect(dark).toMatch(/@media print \{\n {2}:root \{\n {4}color-scheme: light;/);
  });

  it('[UD-011] leaves the files H5P loads without a dark form, so its frames stay light', () => {
    for (const name of ['tokens.css', 'h5p-daylight.css', 'tailwind-theme.css']) {
      expect(css[name], name).not.toMatch(/prefers-color-scheme|color-scheme/);
    }
    // And the server serves H5P's documents the light files only (apps/server/src/h5p/h5pAssets.ts).
    const assets = readFileSync(
      new URL('../../../apps/server/src/h5p/h5pAssets.ts', import.meta.url),
      'utf8',
    );
    expect(assets).toContain('@hvl-interaktiv/design-tokens/tokens.css');
    expect(assets).not.toContain('tokens-dark');
  });
});
