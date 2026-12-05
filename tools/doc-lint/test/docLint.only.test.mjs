/**
 * Tests of doc-lint's `--only` option: a name that matches no check runs nothing, so it is refused instead of being
 * reported as a pass, and the refusal names the checks there are.
 *
 * Spec: DOC-016
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { CHECKS, lint } from '../docLint.mjs';
import { makeHistoryRepo } from './buildHistoryRepo.mjs';
import { removeTempRepos } from './tempRepo.mjs';

afterAll(removeTempRepos);

const DOC_LINT = fileURLToPath(new URL('../docLint.mjs', import.meta.url));

/** Runs doc-lint on a tree with the given arguments. */
const docLint = (root, ...args) =>
  spawnSync(process.execPath, [DOC_LINT, `--root=${root}`, ...args], { encoding: 'utf8' });

describe('[DOC-016] an --only name that matches no check', () => {
  it.each(['buildHistory', 'nonsense', ''])(
    '[DOC-016] «%s» is refused with exit 2 and the names of the checks',
    (only) => {
      // Arrange
      const root = makeHistoryRepo({});
      // Act
      const result = docLint(root, `--only=${only}`);
      // Assert
      expect(result.status).toBe(2);
      expect(result.stdout).toBe('');
      expect(result.stderr).toContain(`no check is named «${only}»`);
      for (const check of CHECKS) expect(result.stderr).toContain(check.name);
    },
  );

  it('[DOC-016] is refused by lint() too, so a caller cannot mistake it for a pass', () => {
    const root = makeHistoryRepo({});
    expect(() => lint(root, 'buildHistory')).toThrow(/no check is named «buildHistory»/);
  });

  it('[DOC-016] a name that matches a check runs that check alone', () => {
    const root = makeHistoryRepo({});
    const result = docLint(root, '--only=build-history');
    expect(result.status).toBe(0);
    expect(result.stdout).toBe('✓ doc-lint: build-history passed.\n');
  });
});
