/**
 * Tests for the prefix the generated stylesheet draws in front of each message of H5P's editor (D-158): the three
 * locales' texts, the same words as our own editor page's error label, one rule for each place a message is written,
 * alternative text without the icon, the hidden style of the status region, and the build's refusal of a prefix
 * without ✗.
 *
 * Spec: UD-013, UD-003, UD-010
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { main, prefixCss, readInputs } from '../scripts/buildFeedbackPrefixes.mjs';

const PACKAGE_DIR = fileURLToPath(new URL('../', import.meta.url));
const css = prefixCss(readInputs());
const temporaryDirs: string[] = [];

/** The block of custom properties for one locale selector. */
const languageBlock = (selector: string): string => css.slice(css.indexOf(selector)).split('}')[0] ?? '';

/** Our editor page's own error label in a locale (apps/server, `page.editor.errorLabel`). */
const serverErrorLabel = (locale: string): string => {
  const path = new URL(`../../../apps/server/src/i18n/locales/${locale}.json`, import.meta.url);
  const messages = JSON.parse(readFileSync(path, 'utf8')) as {
    page: { editor: { errorLabel: string } };
  };
  return messages.page.editor.errorLabel;
};

/** A copy of the package's inputs whose `nb` locale has the given editor section. */
function packageCopyWithEditor(editor: Record<string, string> | undefined): string {
  const dir = mkdtempSync(join(tmpdir(), 'hvl-editor-prefix-'));
  temporaryDirs.push(dir);
  cpSync(join(PACKAGE_DIR, 'src'), join(dir, 'src'), { recursive: true });
  const file = join(dir, 'src', 'locales', 'nb.json');
  const locale = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
  writeFileSync(file, JSON.stringify({ ...locale, editor }));
  return dir;
}

afterEach(() => {
  for (const dir of temporaryDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  vi.restoreAllMocks();
});

describe('[UD-013] the prefix of the H5P editor’s messages', () => {
  it.each([
    ['nn', ':root,\n:lang(nn) {', '✗ Feil:', 'Feil:'],
    ['nb', ':lang(nb),\n:lang(no) {', '✗ Feil:', 'Feil:'],
    ['en', ':lang(en) {', '✗ Error:', 'Error:'],
  ])('[UD-013] carries the %s prefix and its label for the language', (_locale, selector, prefix, label) => {
    // Act
    const block = languageBlock(selector);
    // Assert
    expect(block).toContain(`--hvl-editor-error-prefix: '${prefix}';`);
    expect(block).toContain(`--hvl-editor-error-label: '${label}';`);
  });

  it.each(['nn', 'nb', 'en'])(
    '[UD-013] in %s, uses the words of the error label on our own editor page',
    (locale) => {
      // Act
      const prefix = JSON.parse(
        readFileSync(join(PACKAGE_DIR, 'src', 'locales', `${locale}.json`), 'utf8'),
      ) as { editor: { errorPrefix: string } };
      // Assert
      expect(prefix.editor.errorPrefix).toBe(`✗ ${serverErrorLabel(locale)}:`);
    },
  );

  it('[UD-013] draws it, by a rule of its own, wherever H5P’s editor writes a message', () => {
    // Act
    const rules = css.split('\n\n').filter((r) => r.includes('--hvl-editor-error-prefix) /'));
    const selectors = rules.map((r) => r.split(' {')[0]);
    // Assert
    expect(selectors).toEqual([
      '.h5p-errors > p::before',
      '.h5p-errors:not(:empty):not(:has(> *))::before',
      '.libwrap.errors > p::before',
      '.h5peditor-conflicting-time-msg::before',
    ]);
    // A11Y: the alternative text is the label, so a screen reader reads «Feil:» and not the icon (D-158).
    for (const rule of rules)
      expect(rule).toContain('content: var(--hvl-editor-error-prefix) / var(--hvl-editor-error-label);');
  });

  it('[UD-013] hides the status region that says new messages from sight, not from screen readers', () => {
    // Act
    const rule = css.split('\n\n').find((r) => r.startsWith('.hvl-editor-announcer {')) ?? '';
    // Assert
    expect(rule).toContain('clip-path: inset(50%);');
    expect(rule).toContain('position: absolute;');
    expect(rule).not.toMatch(/display: none|visibility: hidden/);
  });

  it('[UD-013] the build refuses an editor prefix without its icon, or none, and writes nothing', () => {
    // Arrange
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const out = join(mkdtempSync(join(tmpdir(), 'hvl-editor-prefix-out-')), 'prefixes.css');
    temporaryDirs.push(join(out, '..'));
    // Act
    const codes = [
      main([`--dir=${packageCopyWithEditor({ errorPrefix: 'Feil:' })}`, `--out=${out}`]),
      main([`--dir=${packageCopyWithEditor(undefined)}`, `--out=${out}`]),
    ];
    // Assert
    expect(codes).toEqual([1, 1]);
    expect(console.error).toHaveBeenCalledWith(expect.stringMatching(/editor error prefix .* "✗ "/));
    expect(() => readFileSync(out)).toThrow();
  });
});
