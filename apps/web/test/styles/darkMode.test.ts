/**
 * Test that the web app is ready for dark mode (D-176): every colour token its stylesheets and components draw has a
 * dark form, or follows a token that has one, and appears in a dark pairing whose contrast is tested; every pair of
 * colours one class list draws together is a declared dark pairing, or named decoration; and the stylesheet loads
 * the dark forms after the light ones.
 *
 * Spec: UD-001
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const WEB_SRC = join(import.meta.dirname, '..', '..', 'src');
const TOKENS_FILE = join(WEB_SRC, '..', '..', '..', 'packages', 'design-tokens', 'tokens.json');

interface Colour {
  readonly value?: string;
  readonly ref?: string;
  readonly dark?: { readonly value?: string; readonly ref?: string };
}
interface Tokens {
  readonly color: Record<string, Colour>;
  readonly focus: Record<string, { readonly value: string }>;
  readonly darkPairings: { readonly fg: unknown; readonly bg: unknown }[];
}
const tokens = JSON.parse(readFileSync(TOKENS_FILE, 'utf8')) as Tokens;

/** Pairs drawn as decoration only, which carry no meaning and need no contrast: a note box's stripe in Blågrå lys
 * beside its heading (InsightNotes.tsx, ReportPreview.tsx). */
const DECORATIVE: ReadonlySet<string> = new Set(['band on surface']);

const sourcesUnder = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? sourcesUnder(join(dir, entry.name))
      : /\.(css|tsx?)$/.test(entry.name)
        ? [join(dir, entry.name)]
        : [],
  );

/** The colour tokens a text draws: Tailwind's `hvl-*` colour classes, one side's border too, and `var(--hvl-*)`, through
 * the focus tokens. */
function coloursDrawnIn(text: string): Set<string> {
  const names = new Set<string>();
  const add = (name: string) => {
    if (name in tokens.color) names.add(name);
    const focus = tokens.focus[name.replace(/^focus-/, '')];
    for (const [, inner] of focus?.value.matchAll(/var\(--hvl-([\w-]+)\)/g) ?? []) add(inner ?? '');
  };
  for (const [, name] of text.matchAll(
    /\b(?:bg|text|border(?:-[trblxyse])?|fill|stroke|outline|decoration)-hvl-([a-z-]+)/g,
  )) {
    add(name ?? '');
  }
  for (const [, name] of text.matchAll(/var\(--hvl-([\w-]+)\)/g)) add(name ?? '');
  return names;
}

/** Whether a token has a dark form of its own or refers to one that has. */
const hasDarkForm = (name: string): boolean => {
  const token = tokens.color[name];
  if (!token) return false;
  if (token.dark) return true;
  return token.ref !== undefined && hasDarkForm(token.ref);
};

const drawn = [
  ...new Set(sourcesUnder(WEB_SRC).flatMap((file) => [...coloursDrawnIn(readFileSync(file, 'utf8'))])),
].sort();

describe('[UD-001] the web app in dark mode', () => {
  it('[UD-001] the scan finds the colours the web app draws', () => {
    // Assert: the page, its text, its links and the focus ring at least
    expect(drawn).toEqual(
      expect.arrayContaining(['surface-alt', 'ink', 'primary-dark', 'focus-outer', 'focus-inner']),
    );
  });

  it('[UD-001] every colour token the web app draws has a dark form', () => {
    expect(drawn.filter((name) => !hasDarkForm(name))).toEqual([]);
  });

  it('[UD-001] every colour token the web app draws appears in a dark pairing', () => {
    // Arrange
    const paired = new Set(
      tokens.darkPairings.flatMap(({ fg, bg }) => [fg, bg]).filter((side) => typeof side === 'string'),
    );
    // Assert
    expect(drawn.filter((name) => !paired.has(name))).toEqual([]);
  });

  it('[UD-001] every pair of colours drawn together in one class list is a declared dark pairing', () => {
    // Arrange: the class lists that set a background, and the text, border and chart colours drawn on it
    const declared = new Set(tokens.darkPairings.map(({ fg, bg }) => `${String(fg)} on ${String(bg)}`));
    const drawnPairs = sourcesUnder(WEB_SRC).flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(/['"`]([^'"`]*\bbg-hvl-[^'"`]*)['"`]/g)].flatMap(([, list]) => {
        const bgs = [...(list ?? '').matchAll(/(?<![\w:-])bg-hvl-([a-z-]+)/g)].map(([, name]) => name);
        const fgs = [
          ...(list ?? '').matchAll(/(?<![\w:-])(?:text|border(?:-[trblxyse])?|fill|stroke)-hvl-([a-z-]+)/g),
        ].map(([, name]) => name);
        return bgs.flatMap((bg) => fgs.filter((fg) => fg !== bg).map((fg) => `${fg} on ${bg}`));
      }),
    );
    // Act
    const undeclared = [...new Set(drawnPairs)].filter(
      (pair) => !declared.has(pair) && !DECORATIVE.has(pair),
    );
    // Assert
    expect(drawnPairs.length).toBeGreaterThan(10);
    expect(undeclared).toEqual([]);
  });

  it('[UD-001] the stylesheet loads the dark forms after the light ones', () => {
    // Arrange
    const globals = readFileSync(join(WEB_SRC, 'app', 'globals.css'), 'utf8');
    // Act
    const light = globals.indexOf("@import '@hvl-interaktiv/design-tokens/tailwind-theme.css';");
    const dark = globals.indexOf("@import '@hvl-interaktiv/design-tokens/tokens-dark.css';");
    // Assert
    expect(light).toBeGreaterThan(-1);
    expect(dark).toBeGreaterThan(light);
  });
});
