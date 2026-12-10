/**
 * Proves that the ESLint colour and casing bans (`COLOUR_BANS`, `CASING_BANS` in tools/lint-config/restrictedSyntax.mjs)
 * also refuse Tailwind's other ways of writing a banned class: a variant prefix (`md:uppercase`), the important mark
 * on either side (`!uppercase`, `uppercase!`), an arbitrary property in any letter case and with anything after its
 * value (`[text-transform:uppercase]`, `[text-align:justify!important]`) and a hex colour before or after `_`, which
 * stands for a space inside an arbitrary value (`shadow-[0_0_0_3px_#ff9e1b_inset]`). Names that only
 * contain a banned word, and selectors or anchors that are not hex numbers, still pass.
 *
 * Spec: UD-001, UD-002
 */
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { beforeAll, describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const TSX = 'apps/web/src/components/Fixture.tsx';

/** A component whose one element carries `classes` as its className. */
const withClasses = (classes: string): string =>
  `export function Box() {\n  return <div className="${classes}" />;\n}\n`;

describe('the ESLint bans on Tailwind class forms', () => {
  let eslint: ESLint;
  beforeAll(() => {
    eslint = new ESLint({ cwd: ROOT });
  });

  /** The messages of ESLint's no-restricted-syntax rule for code linted as if it were at `path`. */
  async function restrictedMessages(code: string, path = TSX): Promise<string[]> {
    const [result] = await eslint.lintText(code, { filePath: `${ROOT}${path}` });
    return (result?.messages ?? []).filter((m) => m.ruleId === 'no-restricted-syntax').map((m) => m.message);
  }

  it.each([
    ['a breakpoint variant', 'p-2 md:uppercase'],
    ['a state variant', 'hover:uppercase'],
    ['the important mark before', '!uppercase'],
    ['the important mark after', 'uppercase! p-2'],
    ['text-justify behind a variant', 'lg:text-justify'],
    ['the arbitrary text-transform property', '[text-transform:uppercase]'],
    ['the arbitrary text-align property', 'md:[text-align:justify]'],
    ['the arbitrary property in capitals', '[text-transform:UPPERCASE]'],
    ['the arbitrary property marked important', '[text-align:justify!important]'],
    ['the arbitrary property with a second word', '[text-align:justify_!important]'],
    ['justify-all as an arbitrary property', '[text-align:justify-all]'],
  ])('[UD-002] refuses %s', async (_label, classes) => {
    expect((await restrictedMessages(withClasses(classes))).join('\n')).toMatch(/UD-002/);
  });

  it.each([
    ['justify-between', 'flex justify-between'],
    ['a longer class that starts with text-justify', 'text-justify-none'],
    ['a variant on a longer class', 'md:justify-between'],
  ])('[UD-002] accepts %s', async (_label, classes) => {
    expect(await restrictedMessages(withClasses(classes))).toEqual([]);
  });

  it('[UD-002] accepts the banned word inside a longer identifier', async () => {
    const ts = "export const name = 'toUppercase';\nexport const done = 'uppercased';\n";
    expect(await restrictedMessages(ts, 'apps/web/src/lib/fixture.ts')).toEqual([]);
  });

  it.each([
    ['a shadow arbitrary value', 'shadow-[0_0_0_3px_#ff9e1b]'],
    ['a ring arbitrary value', 'ring-[0_0_0_2px_#fff]'],
    ['an outline arbitrary value', 'outline-[2px_solid_#004357]'],
    ['a gradient with stops', 'bg-[linear-gradient(#fff_0%,#000_100%)]'],
    ['a shadow with a word after the colour', 'shadow-[0_0_0_3px_#ff9e1b_inset]'],
    ['an outline that starts with the colour', 'outline-[#004357_solid_2px]'],
  ])('[UD-001] refuses a hex colour beside `_` in %s', async (_label, classes) => {
    expect((await restrictedMessages(withClasses(classes))).join('\n')).toMatch(/UD-001/);
  });

  it('[UD-001] accepts selectors, anchors and ids that are not hex colours', async () => {
    // Arrange
    const ts = [
      "export const id = '#main';",
      'export const anchor = \'href="#section_2"\';',
      "export const tab = 'tab_#1';",
      '',
    ].join('\n');
    // Act
    const messages = await restrictedMessages(ts, 'apps/web/src/lib/fixture.ts');
    // Assert
    expect(messages).toEqual([]);
  });
});
