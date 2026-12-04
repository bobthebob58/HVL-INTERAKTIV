/**
 * Tests the part of the generated stylesheet that serves the list «Ting å sjå på att» (D-200): its four texts in each
 * language, taken from the locale files, its look (HVL's colours from the design tokens, a left edge that follows the
 * writing direction, line height of at least 1.5), the hidden style of its status region, and the build's refusal of a
 * text that is missing or unsafe in a CSS string.
 *
 * Spec: PROD-019, UD-010, UD-002
 */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { prefixCss, readInputs } from '../scripts/buildFeedbackPrefixes.mjs';

const PACKAGE_DIR = fileURLToPath(new URL('../', import.meta.url));
const css = prefixCss(readInputs());
const temporaryDirs: string[] = [];

/** The block of custom properties for one locale selector. */
const languageBlock = (selector: string): string => css.slice(css.indexOf(selector)).split('}')[0] ?? '';

/** The declarations of the rule whose selector is exactly `selector`. */
const ruleOf = (selector: string): string[] => {
  const start = css.indexOf(`\n${selector} {\n`);
  if (start < 0) return [];
  const body = css.slice(start + selector.length + 4, css.indexOf('\n}', start));
  return body.split('\n').map((line) => line.trim());
};

/** A copy of the package's inputs whose `nb` locale has the given `taskReview` section. */
function packageCopyWithReview(taskReview: Record<string, string> | undefined): string {
  const dir = mkdtempSync(join(tmpdir(), 'hvl-task-review-'));
  temporaryDirs.push(dir);
  cpSync(join(PACKAGE_DIR, 'src'), join(dir, 'src'), { recursive: true });
  const file = join(dir, 'src', 'locales', 'nb.json');
  const locale = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
  writeFileSync(file, JSON.stringify({ ...locale, taskReview }));
  return dir;
}

afterEach(() => {
  for (const dir of temporaryDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('[UD-010] the texts of «Ting å sjå på att», per language (D-200)', () => {
  it.each([
    ['nn', ':root,\n:lang(nn) {'],
    ['nb', ':lang(nb),\n:lang(no) {'],
    ['en', ':lang(en) {'],
  ])('[UD-010] carries the %s locale’s four texts', (locale, selector) => {
    // Arrange
    const texts = (
      JSON.parse(readFileSync(join(PACKAGE_DIR, 'src', 'locales', `${locale}.json`), 'utf8')) as {
        taskReview: Record<'heading' | 'intro' | 'allRight' | 'listShown', string>;
      }
    ).taskReview;
    // Act
    const block = languageBlock(selector);
    // Assert
    expect(block).toContain(`--hvl-review-heading: '${texts.heading}';`);
    expect(block).toContain(`--hvl-review-intro: '${texts.intro}';`);
    expect(block).toContain(`--hvl-review-all-right: '${texts.allRight}';`);
    expect(block).toContain(`--hvl-review-list-shown: '${texts.listShown}';`);
  });

  it.each([
    ['missing', { heading: 'Ting å se på igjen', intro: 'x', allRight: 'y' }, /nb.*listShown/],
    ['with a quote', { heading: "Ting' å se", intro: 'x', allRight: 'y', listShown: 'z' }, /quote/],
    ['with a backslash', { heading: 'Ting\\a', intro: 'x', allRight: 'y', listShown: 'z' }, /quote/],
    [
      'with a line break',
      { heading: 'Ting', intro: 'Desse\nSjå', allRight: 'y', listShown: 'z' },
      /line break/,
    ],
    ['empty', { heading: ' ', intro: 'x', allRight: 'y', listShown: 'z' }, /nb.*heading/],
  ])('[UD-010] the build refuses a text that is %s', (_, taskReview, message) => {
    // Act
    const build = () => prefixCss(readInputs(packageCopyWithReview(taskReview)));
    // Assert
    expect(build).toThrow(message);
  });
});

describe('[PROD-019] the look of «Ting å sjå på att» (D-200)', () => {
  it('[UD-002] the box uses HVL’s colours, an edge on the side the text starts, and a line height of 1.5 or more', () => {
    // Act
    const box = ruleOf('.hvl-review');
    // Assert
    expect(box).toEqual(
      expect.arrayContaining([
        'border: 1px solid var(--hvl-brand-blue-grey);',
        'border-inline-start: 0.5rem solid var(--hvl-primary-dark);',
        'background: var(--hvl-surface);',
        'color: var(--hvl-ink);',
        'font-family: var(--hvl-font-ui);',
        'line-height: var(--hvl-line-height-h5p);',
        'text-align: start;',
        'overflow-wrap: break-word;',
      ]),
    );
    expect(box.join(' ')).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|left|right/i);
  });

  it('[PROD-019] the list indents on the side the text starts, and the icon keeps its size', () => {
    // Act
    const list = ruleOf('.hvl-review ul');
    const icon = ruleOf('.hvl-review svg');
    // Assert
    expect(list).toContain('padding-inline-start: 1.5rem;');
    expect(icon).toEqual(expect.arrayContaining(['flex: none;', 'width: 1.25rem;', 'height: 1.25rem;']));
  });

  it('[PROD-019] the box is hidden while its `hidden` attribute is set, whatever else styles it', () => {
    // Act
    const hidden = ruleOf('.hvl-review[hidden]');
    // Assert
    expect(hidden).toEqual(['display: none;']);
  });

  it('[PROD-019] the status region takes no room on screen and stays readable to screen readers', () => {
    // Act
    const region = ruleOf('.hvl-review-announcer');
    // Assert
    expect(region).toEqual([
      'position: absolute;',
      'width: 1px;',
      'height: 1px;',
      'overflow: hidden;',
      'clip-path: inset(50%);',
      'white-space: nowrap;',
    ]);
  });
});
