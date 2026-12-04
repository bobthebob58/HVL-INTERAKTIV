/**
 * Tests of HVL's signal colours in the tokens (D-199): the three the manual adds to Sjøgrønn and Oransje carry its
 * printed values, every signal fill carries near-black text that passes in both modes, the fills and that text keep
 * their values in dark mode, and the raised card's shadow is mixed from a colour token like the card's own.
 *
 * Spec: UD-001, UD-003, UD-009
 */
import { describe, expect, it } from 'vitest';
import { contrastRatio, MINIMUM_RATIO } from '../scripts/contrast.mjs';
import { darkHex, darkPairingHex } from '../scripts/darkTokens.mjs';
import { generateAll } from '../scripts/tokenCss.mjs';
import { colourHex, pairingHex, readTokens } from '../scripts/tokenModel.mjs';

interface Pairing {
  readonly fg: unknown;
  readonly bg: unknown;
  readonly use: keyof typeof MINIMUM_RATIO;
}

const tokens = readTokens() as { pairings: Pairing[]; darkPairings: Pairing[] };
const css = generateAll(tokens);

/** The signal colours a tag or a tile head is filled with, behind `ink-on-signal` text. */
const SIGNAL_FILLS = [
  'signal-light-blue',
  'signal-yellow',
  'signal-green',
  'brand-orange',
  'brand-sea-green',
] as const;

/** Whether a list declares `fg` on `bg` as text. */
const declaredText = (list: readonly Pairing[], fg: string, bg: string): boolean =>
  list.some((p) => p.fg === fg && p.bg === bg && p.use === 'text');

describe('[UD-001] HVL’s signal colours (D-199)', () => {
  it('[UD-001] Lys blå, Gul and Grønn have the values printed in the manual', () => {
    // Act
    const values = ['signal-light-blue', 'signal-yellow', 'signal-green'].map((name) =>
      colourHex(tokens, name).toUpperCase(),
    );
    // Assert
    expect(values).toEqual(['#64D0DF', '#F9DE45', '#96DE99']);
  });

  it.each(SIGNAL_FILLS)('[UD-003] near-black text on %s is a declared text pairing that passes', (fill) => {
    // Assert
    expect(declaredText(tokens.pairings, 'ink-on-signal', fill)).toBe(true);
    expect(
      contrastRatio(pairingHex(tokens, 'ink-on-signal'), pairingHex(tokens, fill)),
    ).toBeGreaterThanOrEqual(MINIMUM_RATIO.text);
  });

  it.each(SIGNAL_FILLS)('[UD-003] in dark mode, near-black text on %s is declared and passes', (fill) => {
    // Assert
    expect(declaredText(tokens.darkPairings, 'ink-on-signal', fill)).toBe(true);
    expect(
      contrastRatio(darkPairingHex(tokens, 'ink-on-signal'), darkPairingHex(tokens, fill)),
    ).toBeGreaterThanOrEqual(MINIMUM_RATIO.text);
  });

  it('[UD-001] the fills and the text on them keep their light values in dark mode', () => {
    // Act
    const changed = [...SIGNAL_FILLS, 'ink-on-signal'].filter(
      (name) => darkHex(tokens, name).toUpperCase() !== colourHex(tokens, name).toUpperCase(),
    );
    // Assert
    expect(changed).toEqual([]);
    expect(colourHex(tokens, 'ink-on-signal').toUpperCase()).toBe('#111111');
  });

  it('[UD-001] the body text colour would fail on the fills in dark mode, which is why the tags have their own', () => {
    // Act
    const passing = SIGNAL_FILLS.filter(
      (fill) =>
        contrastRatio(darkPairingHex(tokens, 'ink'), darkPairingHex(tokens, fill)) >= MINIMUM_RATIO.text,
    );
    // Assert
    expect(passing).toEqual([]);
  });

  it('[UD-009] the raised card’s shadow is mixed from a colour token, deeper than the card’s own', () => {
    // Act
    const raised = /--hvl-shadow-card-raised: ([^;]+);/.exec(css['tokens.css'] ?? '')?.[1] ?? '';
    const share = (shadow: string) => Number(/var\(--hvl-backdrop\) (\d+)%/.exec(shadow)?.[1] ?? 0);
    const card = /--hvl-shadow-card: ([^;]+);/.exec(css['tokens.css'] ?? '')?.[1] ?? '';
    // Assert
    expect(raised).toMatch(/color-mix\(in srgb, var\(--hvl-backdrop\) \d+%, transparent\)/);
    expect(raised).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
    expect(share(raised)).toBeGreaterThan(share(card));
    expect(css['tailwind-theme.css']).toContain('--shadow-card-raised: var(--hvl-shadow-card-raised);');
  });
});
