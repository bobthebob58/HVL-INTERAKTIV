/**
 * Test that no stylesheet of the web app sets the root font size: the page opts into the operating system's text size
 * (`<meta name="text-scale">`, D-174), and the browser scales `1rem` only while nothing on `html` or `:root` fixes it.
 *
 * Spec: UD-008, UD-002
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const WEB = join(import.meta.dirname, '..', '..');
const TOKENS = join(WEB, '..', '..', 'packages', 'design-tokens', 'dist');

const cssUnder = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? cssUnder(join(dir, entry.name))
      : entry.name.endsWith('.css')
        ? [join(dir, entry.name)]
        : [],
  );

/** The last compound of a selector: the element it styles. */
const subjectOf = (selector: string): string =>
  selector
    .trim()
    .split(/[\s>+~]+/)
    .at(-1) ?? '';

/** Whether a selector list styles the root itself, e.g. `html`, `:root`, `html[lang]`. */
const isRoot = (selector: string): boolean =>
  selector.split(',').some((one) => /^(html|:root)\b[^\s>+~]*$/.test(subjectOf(one)));

/** The rules whose selector is the root (`html` or `:root`) and that set `font` or `font-size`. */
function rootFontRules(css: string): string[] {
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g);
  return [...rules]
    .filter(([, selector]) => isRoot(selector ?? ''))
    .filter(([, , body]) => /(^|[;\s])font(-size)?\s*:/.test(body ?? ''))
    .map(([, selector]) => (selector ?? '').trim());
}

describe('[UD-008] the root font size is the browser’s', () => {
  it('[UD-008] no stylesheet of the web app or its tokens sets font or font-size on html or :root', () => {
    // Arrange
    const files = [...cssUnder(join(WEB, 'src')), ...cssUnder(TOKENS)];
    // Act
    const found = files.flatMap((file) =>
      rootFontRules(readFileSync(file, 'utf8')).map((rule) => `${relative(WEB, file)}: ${rule}`),
    );
    // Assert
    expect(files.length).toBeGreaterThan(3);
    expect(found).toEqual([]);
  });

  it('[UD-008] the check finds a root font size where there is one', () => {
    // Act and assert: the rule this test exists to catch; not a token named after font size, nor a size set on an
    // element inside the root (the shortlist's print rule)
    expect(rootFontRules('html { font-size: 16px; }')).toEqual(['html']);
    expect(rootFontRules('@media print { :root[data-x] { font: 1rem serif } }')).toEqual([':root[data-x]']);
    expect(rootFontRules(':root { --hvl-font-size-min: 1rem; color: red }')).toEqual([]);
    expect(rootFontRules('html[data-insight-print] .insight-shortlist { font-size: 2rem }')).toEqual([]);
  });
});
