/**
 * applySteps — the programs the apply command (`npm run deps:apply`) starts after it has written the pins: the lock
 * refresh, `npm ci`, the SBOM and the dependency checks, each with its output shown (D-215).
 *
 * Why: these programs run code from the registry (`npm ci` runs the install scripts the repository approves). The
 *      job's GitHub token must never reach them, and a failure must say which step failed and what was left behind.
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - SECURITY: every program starts without a shell, each argument separate, in the repository's root folder, and
 *     with the environment of gitEnvironment: the given environment without `GITHUB_TOKEN`, `GH_TOKEN`,
 *     `GIT_ASKPASS` and `SSH_ASKPASS`.
 *   - SECURITY: the lock file is refreshed with `npm install --package-lock-only --ignore-scripts`, so no install
 *     script runs, and never with `npm dedupe` (D-159).
 *   - The checks run in order (`npm ci`, `npm run sbom`, `check:pins`, `check:lockfile`, `check:licences`,
 *     `check:audit`, and `check:workflows` when an action changed) and stop at the first that fails.
 * Collaborators: tools/factory/factorySources.mjs (gitEnvironment), ./applyCli.mjs, npm.
 * Tests: tools/dependency-update/test/applySteps.test.mjs, tools/dependency-update/test/applyCli.test.mjs
 */
import { spawn } from 'node:child_process';
import { gitEnvironment } from '../factory/factorySources.mjs';

/** The arguments of npm that refresh the lock file without running any install script. */
export const LOCK_REFRESH = ['install', '--package-lock-only', '--ignore-scripts'];

const CHECK_NAMES = ['pins', 'lockfile', 'licences', 'audit'];

/**
 * A runner for the steps: no shell, the output shown, the repository as its folder, no token.
 * @param {string} root - The repository's root folder.
 * @param {Record<string, string | undefined>} env - The environment to start from; its credentials are dropped.
 * @returns {(program: string, args: string[]) => Promise<number>} Runs a program; resolves to its exit code.
 */
export const runVisible = (root, env) => (program, args) =>
  new Promise((resolve) => {
    const child = spawn(program, args, {
      cwd: root,
      stdio: 'inherit',
      shell: false,
      env: gitEnvironment(env),
    });
    child.on('error', () => resolve(1));
    child.on('close', (code) => resolve(code ?? 1));
  });

/**
 * Runs `npm ci`, the SBOM and the checks in order, until one fails.
 * @param {(program: string, args: string[]) => Promise<number>} runStep - Runs one step (runVisible).
 * @param {boolean} actions - Whether an action changed, which adds `check:workflows`.
 * @returns {Promise<string | undefined>} The failed step as it was typed (`npm run check:audit`); none when all
 *   passed.
 */
export async function runChecks(runStep, actions) {
  const steps = [['ci'], ['run', 'sbom'], ...CHECK_NAMES.map((name) => ['run', `check:${name}`])];
  if (actions) steps.push(['run', 'check:workflows']);
  for (const step of steps) if ((await runStep('npm', step)) !== 0) return `npm ${step.join(' ')}`;
  return undefined;
}

/**
 * What to say when the lock refresh fails after the manifests are written.
 * @param {string[]} files - The files the command wrote.
 * @returns {string[]} The lines: what failed, which files are changed, and the command that undoes them.
 */
export const lockRefreshFailure = (files) => [
  `npm ${LOCK_REFRESH.join(' ')} failed; the lock file is not refreshed.`,
  `These files are changed: ${files.join(', ')}.`,
  `Undo them with: git checkout -- ${[...files, 'package-lock.json'].join(' ')}`,
];
