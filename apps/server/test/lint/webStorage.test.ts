/**
 * Proves the lint rule for browser memory in the web app (eslint.config.mjs, D-201): the web app's code may not
 * use `localStorage`, `sessionStorage` or `document.cookie`, so what the privacy papers say about browser storage
 * stays true; the one file that keeps the «came from Canvas» marker is the exception, and tests are not covered.
 *
 * Spec: DATA-006, LTI-003
 */
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { beforeAll, describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const STORAGE_RULES = ['no-restricted-globals', 'no-restricted-properties'];
const FLAG_FILE = 'apps/web/src/features/canvasReturn/canvasReturnFlag.ts';

describe('[DATA-006] the lint rule for browser memory in the web app', () => {
  let eslint: ESLint;
  /** The storage rules a piece of code breaks, as if it were the file at `path`. */
  const storageRulesBroken = async (code: string, path: string): Promise<string[]> => {
    const [result] = await eslint.lintText(code, { filePath: `${ROOT}${path}` });
    return (result?.messages ?? [])
      .map((message) => message.ruleId ?? '')
      .filter((id) => STORAGE_RULES.includes(id));
  };
  beforeAll(() => {
    eslint = new ESLint({ cwd: ROOT });
  });

  it.each([
    ['the tab’s memory', "export const a = () => sessionStorage.getItem('x');", STORAGE_RULES[0]],
    ['the lasting memory', "export const b = () => localStorage.setItem('x', '1');", STORAGE_RULES[0]],
    [
      'the tab’s memory through window',
      'export const c = () => window.sessionStorage.clear();',
      STORAGE_RULES[1],
    ],
    ['a cookie', "export const d = () => { document.cookie = 'x=1'; };", STORAGE_RULES[1]],
  ])(
    '[DATA-006] refuses %s in the web app’s code',
    async (_label, code, rule) => {
      expect(await storageRulesBroken(code, 'apps/web/src/features/fixture.ts')).toEqual([rule]);
    },
    60_000,
  );

  it('[DATA-006] allows the tab’s memory in the one file that keeps the «came from Canvas» marker', async () => {
    // Act
    const broken = await storageRulesBroken(
      "export const a = () => window.sessionStorage.getItem('hvli-fra-canvas');",
      FLAG_FILE,
    );
    // Assert
    expect(broken).toEqual([]);
  }, 60_000);

  it('[DATA-006] does not cover the web app’s tests, which set up the memory they read', async () => {
    // Act
    const broken = await storageRulesBroken(
      'export const a = () => window.sessionStorage.clear();',
      'apps/web/test/features/fixture.test.tsx',
    );
    // Assert
    expect(broken).toEqual([]);
  }, 60_000);
});
