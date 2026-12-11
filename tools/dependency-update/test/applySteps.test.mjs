/**
 * Tests the steps the apply command runs (D-215): every program starts without the GitHub token, the heading says
 * whether the files are written, and a failed lock refresh names the written files and how to undo them.
 *
 * Spec: NFR-009, SEC-007
 */
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { main } from '../applyCli.mjs';
import { LOCK_REFRESH, lockRefreshArguments, refreshLock, runVisible } from '../applySteps.mjs';
import { fakeRepository, fakeSeams } from './applyFixture.mjs';

const SEEN = [
  'const e = process.env;',
  "const names = ['GITHUB_TOKEN', 'GH_TOKEN', 'GIT_ASKPASS', 'SSH_ASKPASS'];",
  'const seen = names.filter((name) => e[name] !== undefined);',
  "require('node:fs').writeFileSync('seen.txt', seen.join(',') || 'none');",
].join(' ');

describe('[SEC-007] the programs the apply command starts', () => {
  it('[SEC-007] a step runs in the repository and is handed no GitHub token, though the environment holds one', async () => {
    // Act
    const folder = mkdtempSync(join(tmpdir(), 'apply-steps-'));
    const secrets = {
      GITHUB_TOKEN: 'ghs_secret',
      GH_TOKEN: 'gho_secret',
      GIT_ASKPASS: '/x',
      SSH_ASKPASS: '/y',
    };
    const env = { ...process.env, ...secrets };
    const code = await runVisible(folder, env)(process.execPath, ['-e', SEEN]);
    // Assert
    expect(code).toBe(0);
    expect(readFileSync(join(folder, 'seen.txt'), 'utf8')).toBe('none');
  });
});

describe('[NFR-009] what a real run says', () => {
  it('[NFR-009] a run that writes says «Writes:», and only a dry run says «Would write:»', async () => {
    // Act
    const root = fakeRepository();
    const run = fakeSeams(root);
    await main(['--no-install', '--today', '2026-12-11', 'actions/setup-node@7.2.0'], run.seams);
    // Assert
    expect(run.out[0]).toBe('Writes:');
    expect(run.out).not.toContain('Would write:');
    expect(run.out).toContain('Wrote .github/workflows/ci.yml.');
  });

  it('[NFR-009] when the lock refresh fails after the manifests are written, the message names them and how to undo them', async () => {
    // Act
    const root = fakeRepository();
    const run = fakeSeams(root, { failing: 'install' });
    const code = await main(['--today', '2026-12-11', '@fastify/busboy@3.2.7', 'zod@4.2.0'], run.seams);
    const text = run.err.join('\n');
    // Assert
    expect(code).toBe(1);
    expect(text).toMatch(
      /npm install --package-lock-only --ignore-scripts failed; the lock file is not refreshed\./,
    );
    expect(text).toMatch(/These files are changed: apps\/server\/package\.json\./);
    expect(text).toMatch(/Undo them with: git checkout -- apps\/server\/package\.json package-lock\.json/);
    expect(run.calls).toEqual([
      ['npm', 'install', '--package-lock-only', '--ignore-scripts', '--before=2026-12-04T00:00:00.000Z'],
      ['npm', 'install', '--package-lock-only', '--ignore-scripts'],
    ]);
  });
});

describe('[SEC-007] the lock refresh takes only releases that are old enough', () => {
  const recording = (codes) => {
    const calls = [];
    return { calls, runStep: async (program, args) => (calls.push([program, ...args]), codes.shift()) };
  };

  it('[SEC-007] npm is asked for releases from before the day that is the minimum age back', () => {
    expect(lockRefreshArguments('2026-12-11', 7)).toEqual([
      ...LOCK_REFRESH,
      '--before=2026-12-04T00:00:00.000Z',
    ]);
    expect(lockRefreshArguments('2027-01-04', 7)).toEqual([
      ...LOCK_REFRESH,
      '--before=2026-12-28T00:00:00.000Z',
    ]);
    expect(LOCK_REFRESH).toEqual(['install', '--package-lock-only', '--ignore-scripts']);
  });

  it('[SEC-007] a refresh that passes with the age limit is not repeated without it', async () => {
    const run = recording([0]);
    expect(await refreshLock(run.runStep, '2026-12-11', 7)).toBe('aged');
    expect(run.calls).toEqual([['npm', ...LOCK_REFRESH, '--before=2026-12-04T00:00:00.000Z']]);
  });

  it('[NFR-009] when the refresh held to old enough releases fails, it runs once more without the limit', async () => {
    // Act
    const run = recording([1, 0]);
    const result = await refreshLock(run.runStep, '2026-12-11', 7);
    const both = recording([1, 1]);
    // Assert
    expect(result).toBe('any age');
    expect(run.calls).toEqual([
      ['npm', ...LOCK_REFRESH, '--before=2026-12-04T00:00:00.000Z'],
      ['npm', ...LOCK_REFRESH],
    ]);
    expect(await refreshLock(both.runStep, '2026-12-11', 7)).toBeUndefined();
  });

  it('[NFR-009] the command says which way the lock file was refreshed', async () => {
    // Act
    const aged = fakeSeams(fakeRepository());
    await main(['--no-install', '--today', '2026-12-11', '@fastify/busboy@3.2.7'], aged.seams);
    const root = fakeRepository();
    const young = fakeSeams(root);
    const plain = young.seams.runStep;
    young.seams.runStep = async (program, args) =>
      args.some((arg) => arg.startsWith('--before=')) ? 1 : plain(program, args);
    const code = await main(['--no-install', '--today', '2026-12-11', '@fastify/busboy@3.2.7'], young.seams);
    // Assert
    expect(aged.out.join('\n')).toMatch(/Every package npm chose for the lock file is at least 7 days old\./);
    expect(code).toBe(0);
    expect(young.out.join('\n')).toMatch(
      /The lock refresh held to releases at least 7 days old failed \(npm's output is above\), so the lock file was refreshed without that limit\./,
    );
    expect(young.out.join('\n')).not.toMatch(/Every package npm chose/);
  });
});
