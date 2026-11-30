/**
 * What the dark-mode suite reads from a page (D-176): how light a computed colour is, the token values a document
 * resolved, and which recorded H5P problems a web view's frames may show (the frames stay light, so they are the
 * light scans' own).
 *
 * Why: the suite asserts that the web app went dark and that H5P's frames, print and forced colours did not, from
 *      the colours the browser computed, not from the stylesheet's text.
 * Spec: UD-001, UD-012, UD-030
 * Invariants:
 *   - Luminance is WCAG 2.x relative luminance of an `rgb()`/`rgba()` computed colour; a transparent colour is null.
 * Collaborators: ./catalogue.ts (`WebView`), ./upstreamFindings.ts, ./upstreamRegister.ts, ../darkMode.a11y.test.ts.
 * Tests: apps/server/a11y/darkMode.a11y.test.ts
 */
import type { Frame, Page } from 'playwright-core';
import type { WebView } from './catalogue.js';
import { recordedFor } from './upstreamFindings.js';
import type { UpstreamFinding } from './upstreamRegister.js';

const channel = (value: number): number => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/**
 * The WCAG relative luminance of a computed colour.
 * @param computed - A computed colour, e.g. `rgb(16, 22, 25)`.
 * @returns 0 (black) to 1 (white), or null for a transparent or unreadable colour.
 */
export function luminanceOf(computed: string): number | null {
  const parts = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(computed);
  if (!parts || parts[4] === '0') return null;
  const [r, g, b] = [parts[1], parts[2], parts[3]].map((part) => channel(Number(part)));
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

/**
 * The computed background of the page's body and the root's `color-scheme`.
 * @param target - A page or a frame.
 * @returns The body's background colour and the root's scheme.
 */
export const schemeOf = (target: Page | Frame): Promise<{ background: string; colorScheme: string }> =>
  target.evaluate(() => ({
    background: getComputedStyle(document.body).backgroundColor,
    colorScheme: getComputedStyle(document.documentElement).colorScheme,
  }));

/**
 * The value a document resolved for one of the `--hvl-*` tokens.
 * @param target - A page or a frame.
 * @param name - The custom property, e.g. `--hvl-surface`.
 * @returns The value, trimmed and lower case.
 */
export const tokenValue = (target: Page | Frame, name: string): Promise<string> =>
  target.evaluate(
    (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim().toLowerCase(),
    name,
  );

/**
 * The recorded H5P problems a web view may show: its frames are H5P's, unchanged by dark mode.
 * @param view - The web view.
 * @returns The entries the light scans of the same view accept.
 */
export function recordedInView(view: WebView): UpstreamFinding[] {
  if (view.kind === 'route' && view.path === '/aktivitet/ny') return recordedFor('hub', '*');
  if (view.kind === 'activity')
    return recordedFor(view.tab === 'edit' ? 'editor' : 'player', 'H5P.MultiChoice');
  if (view.kind === 'canvas') return recordedFor('player', 'H5P.MultiChoice');
  return [];
}
