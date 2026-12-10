/**
 * Tests of the tokens of the warmer look (D-183): the display face for the large page headings, the corner radii and
 * the card shadow, and the welcome band's decoration: Sjøgrønn (sea green), Blågrå lys (light blue-grey) and Oransje
 * (orange) on Mørk blå 2 (dark blue 2), each a recorded non-text pairing in light and dark mode, with dark forms that
 * keep their colour, since the band keeps its colour in both modes (D-176).
 *
 * Spec: UD-001, UD-002
 */
import { describe, expect, it } from 'vitest';
import { generateAll } from '../scripts/tokenCss.mjs';
import { readTokens } from '../scripts/tokenModel.mjs';

interface Pairing {
  readonly fg: unknown;
  readonly bg: unknown;
  readonly use: string;
}
interface Tokens {
  readonly font: Record<string, { readonly value: string }>;
  readonly color: Record<string, { readonly value?: string; readonly dark?: { readonly value?: string } }>;
  readonly pairings: readonly Pairing[];
  readonly darkPairings: readonly Pairing[];
}

const tokens = readTokens() as Tokens;
const css = generateAll(tokens) as Record<string, string>;
/** The decoration the welcome band draws on Mørk blå 2 (D-183). */
const BAND_DECORATION = ['brand-sea-green', 'brand-blue-grey', 'brand-orange'] as const;
const nonTextOn = (list: readonly Pairing[], fg: string, bg: string) =>
  list.some((p) => p.fg === fg && p.bg === bg && p.use === 'non-text');

describe('[UD-002] the display face of the large page headings', () => {
  it('[UD-002] font.display is the Georgia stack, a custom property and a Tailwind font', () => {
    // Assert
    expect(tokens.font['display']?.value).toBe('Georgia, "Times New Roman", serif');
    expect(css['tokens.css']).toContain("--hvl-font-display: Georgia, 'Times New Roman', serif;");
    expect(css['tailwind-theme.css']).toContain('--font-display: var(--hvl-font-display);');
  });
});

describe('[UD-001] the shapes of the warmer look', () => {
  it('[UD-001] cards and pill buttons have radius tokens, and Tailwind classes for them', () => {
    // Assert
    expect(css['tokens.css']).toMatch(/--hvl-radius-card: [\d.]+rem;/);
    expect(css['tokens.css']).toContain('--hvl-radius-pill: 999px;');
    expect(css['tailwind-theme.css']).toContain('--radius-card: var(--hvl-radius-card);');
    expect(css['tailwind-theme.css']).toContain('--radius-pill: var(--hvl-radius-pill);');
  });

  it('[UD-001] the card shadow is mixed from a colour token, never a colour literal', () => {
    // Act
    const shadow = /--hvl-shadow-card: ([^;]+);/.exec(css['tokens.css'] ?? '')?.[1] ?? '';
    // Assert
    expect(shadow).toMatch(/color-mix\(in srgb, var\(--hvl-backdrop\) \d+%, transparent\)/);
    expect(shadow).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
    expect(css['tailwind-theme.css']).toContain('--shadow-card: var(--hvl-shadow-card);');
  });
});

describe('[UD-001] the welcome band in light and dark mode', () => {
  it.each(BAND_DECORATION)(
    '[UD-001] %s on Mørk blå 2 is a recorded non-text pairing in both modes',
    (name) => {
      // Assert
      expect(nonTextOn(tokens.pairings, name, 'primary-dark')).toBe(true);
      expect(nonTextOn(tokens.darkPairings, name, 'header-bg')).toBe(true);
    },
  );

  it('[UD-001] the decoration keeps its colour in dark mode, on a band that keeps its own', () => {
    // Assert
    for (const name of BAND_DECORATION) {
      expect(tokens.color[name]?.dark?.value).toBe(tokens.color[name]?.value);
    }
  });

  it("[UD-001] the band's pill button, Mørk blå 2 on white, is a text pairing in both modes", () => {
    // Assert
    const text = (list: readonly Pairing[]) =>
      list.some((p) => p.fg === 'header-bg' && p.bg === 'header-text' && p.use === 'text');
    expect([text(tokens.pairings), text(tokens.darkPairings)]).toEqual([true, true]);
  });
});
