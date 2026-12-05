/**
 * Tests of how the allowance list is read (D-206): a key written twice, for a file or for a form within one file's
 * entry, is a problem of the list itself, since JSON keeps the last of the two and a second, higher entry would
 * raise an allowance without any number in the diff going up; both the check and the command that lowers the list
 * refuse it.
 *
 * Spec: DOC-016
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { duplicateKey } from '../lib/buildHistoryAllowanceFile.mjs';
import { ALLOWANCE_FILE } from '../lib/buildHistoryAllowance.mjs';
import { checkHistory, makeHistoryRepo, OVER } from './buildHistoryRepo.mjs';
import { removeTempRepos } from './tempRepo.mjs';

afterAll(removeTempRepos);

const TOOL = fileURLToPath(new URL('..', import.meta.url));
// WHY: the check reads this file too, so the samples of history are put together here and never written out whole.
const STEP = (n) => ['Added in step', n].join(' ');
const PAGE = `# A\n\n${STEP(3)}, D-101.\n${STEP(4)}, D-102.\n${STEP(5)}, D-103.\n`;
const list = (...lines) => `${lines.join('\n')}\n`;
const TWICE = list('{', '  "docs/ops/a.md": { "step": 1 },', '  "docs/ops/a.md": { "step": 3 }', '}');

describe('[DOC-016] a key written twice in the allowance list', () => {
  it.each([
    ['a file', TWICE, { key: 'docs/ops/a.md', lines: [2, 3] }],
    [
      'a form of one file',
      list('{', '  "docs/ops/a.md": { "step": 1,', '    "step": 3 }', '}'),
      { key: 'step', lines: [2, 3] },
    ],
    [
      'a file spelt with an escape',
      list('{"docs/ops/a.md": {"step": 1},', '"docs/ops/\\u0061.md": {"step": 3}}'),
      { key: 'docs/ops/a.md', lines: [1, 2] },
    ],
  ])('[DOC-016] is found when it is %s', (_what, text, expected) => {
    expect(duplicateKey(text)).toEqual(expected);
  });

  it.each([
    list('{', '  "docs/ops/a.md": { "step": 1 },', '  "docs/ops/b.md": { "step": 1 }', '}'),
    list('{ "a\\"b.md": { "step": 1 }, "a\\"b.md ": { "step": 1 } }'),
    '{}',
  ])('[DOC-016] is not found in %j', (text) => {
    expect(duplicateKey(text)).toBeNull();
  });

  it('[DOC-016] the check reports it on the second line, not the higher count', () => {
    // Arrange
    const once = makeHistoryRepo({ 'docs/ops/a.md': PAGE, [ALLOWANCE_FILE]: '{"docs/ops/a.md":{"step":1}}' });
    const twice = makeHistoryRepo({ 'docs/ops/a.md': PAGE, [ALLOWANCE_FILE]: TWICE });
    // Act
    const [single, double] = [once, twice].map(checkHistory);
    // Assert
    expect(single).toEqual([
      `docs/ops/a.md:3 has 3 build step numbers, its allowance is 1: ${OVER.split(': ')[1]}; on lines 3, 4, 5`,
    ]);
    expect(double).toEqual([
      expect.stringMatching(
        new RegExp(`^${ALLOWANCE_FILE}:3 names "docs/ops/a\\.md" twice \\(lines 2 and 3\\)`),
      ),
    ]);
  });

  it('[DOC-016] the command that lowers the list prints the same line and exits 1', () => {
    // Arrange
    const root = makeHistoryRepo({ 'docs/ops/a.md': PAGE, [ALLOWANCE_FILE]: TWICE });
    // Act
    const lower = spawnSync(process.execPath, [`${TOOL}/historyAllowance.mjs`, `--root=${root}`], {
      encoding: 'utf8',
    });
    // Assert
    expect(lower.status).toBe(1);
    expect(lower.stderr.split('\n')[0]).toBe(
      `✗ ${checkHistory(root)[0].replace(/^(\S+:\d+) /, '$1 [DOC-016 build-history] ')}`,
    );
  });
});
