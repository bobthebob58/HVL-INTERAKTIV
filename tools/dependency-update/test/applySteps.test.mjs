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
import { runVisible } from '../applySteps.mjs';
import { fakeRepository, fakeSeams } from './applyFixture.mjs';

const SEEN = [
  'const e = process.env;',
  "const seen = ['GITHUB_TOKEN', 'GH_TOKEN', 'GIT_ASKPASS'].filter((name) => e[name] !== undefined);",
  "require('node:fs').writeFileSync('seen.txt', seen.join(',') || 'none');",
].join(' ');

describe('[SEC-007] the programs the apply command starts', () => {
  it('[SEC-007] a step runs in the repository and is handed no GitHub token, though the environment holds one', async () => {
    // Act
    const folder = mkdtempSync(join(tmpdir(), 'apply-steps-'));
    const env = { ...process.env, GITHUB_TOKEN: 'ghs_secret', GH_TOKEN: 'gho_secret', GIT_ASKPASS: '/x' };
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
    expect(run.calls).toEqual([['npm', 'install', '--package-lock-only', '--ignore-scripts']]);
  });
});
