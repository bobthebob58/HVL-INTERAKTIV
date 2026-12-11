/**
 * publishedFiles — the published files that differ between two versions of a package, from `npm diff`, split into
 * code the service runs and the rest, with the package's own test files named apart (D-215, D-217).
 *
 * Why: for a package a production install keeps, whether any file the service runs changed decides whether the step
 *      needs the full gate (D-147). A change of documents, type declarations, source maps or licence files alone does
 *      not. Since the split decides how much checking an update gets, a file whose kind is in doubt counts as running.
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - SECURITY: the package name and both versions are checked (a plain `1.2.3`, ./versionSteps.mjs) before
 *     `npm diff` runs; npm runs without a shell, each argument separate, and lists names only (`--diff-name-only`).
 *   - SECURITY: npm runs in the repository's root folder, with five minutes and 64 MB of output for two large
 *     tarballs, and with the environment of gitEnvironment (no GitHub token, no askpass program).
 *   - A file is «other» only when (a) its base name is LICENSE, LICENCE, README, CHANGELOG, CHANGES, HISTORY,
 *     AUTHORS or NOTICE, in any case, alone or followed by `.` or `-` and more (`LICENSE-MIT`, `README.nb.md`), and
 *     its ending is none or `.md`, `.markdown`, `.txt` or `.rst`; or (b) it ends in `.md`, `.markdown` or `.txt` (a
 *     document), `.d.ts`, `.d.mts` or `.d.cts` (a type declaration) or `.map` (a source map). A folder never makes a
 *     file «other»: `docs/index.js` and `test/a.test.js` run. Every other file, `package.json` included, runs.
 *   - The package's own test files (under a `test`, `tests` or `__tests__` folder at any depth, or with `.test.` or
 *     `.spec.` in the file name) are named in `ownTests` and stay in `running`, so they never lower how much checking
 *     an update gets (D-217). A file that is «other» is never among them.
 * Collaborators: tools/factory/factorySources.mjs (gitEnvironment), ./versionSteps.mjs, ./applyReview.mjs,
 *   ./applyCli.mjs, npm.
 * Tests: tools/dependency-update/test/publishedFiles.test.mjs
 */
import { execFile } from 'node:child_process';
import { gitEnvironment } from '../factory/factorySources.mjs';
import { versionParts } from './versionSteps.mjs';

const PACKAGE = /^(@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/;
const TIME_LIMIT_MS = 5 * 60_000;
const OUTPUT_LIMIT = 64 * 1024 * 1024;
const NOTICE_NAME = /^(licen[cs]e|readme|changelog|changes|history|authors|notice)([.-].*)?$/i;
const NOTICE_ENDING = /^(|\.md|\.markdown|\.txt|\.rst)$/i;
const NOT_RUNNING_ENDING = /(\.md|\.markdown|\.txt|\.d\.[cm]?ts|\.map)$/i;
const TEST_FOLDER = /(^|\/)(test|tests|__tests__)\//;
const TEST_NAME = /\.(test|spec)\.[^/]*$/;

/**
 * A runner for `npm diff`: no shell, the repository as its folder, long enough for a large package, no token.
 * @param {string} root - The repository's root folder.
 * @param {{ env?: Record<string, string | undefined>, execute?: typeof execFile }} [options] - The environment to
 *   clean, and how to start a program.
 * @returns {(program: string, args: string[]) => Promise<string>} Runs a program and gives its standard output.
 */
export const npmDiffRunner =
  (root, { env = process.env, execute = execFile } = {}) =>
  (program, args) =>
    new Promise((resolve, reject) => {
      const options = {
        cwd: root,
        timeout: TIME_LIMIT_MS,
        maxBuffer: OUTPUT_LIMIT,
        env: gitEnvironment(env),
      };
      execute(program, args, options, (error, stdout) => (error ? reject(error) : resolve(String(stdout))));
    });

/**
 * The published files that differ between two versions of a package.
 * @param {string} name - The package's name.
 * @param {string} from - The version before, `1.2.3`.
 * @param {string} to - The version after, `1.2.3`.
 * @param {{ run: (program: string, args: string[]) => Promise<string> }} options - How to run npm (npmDiffRunner).
 * @returns {Promise<string[]>} The files' paths inside the package.
 * @throws {Error} When the name or a version is not plain, or npm fails.
 */
export async function publishedFileChanges(name, from, to, { run } = {}) {
  if (!PACKAGE.test(name ?? '')) throw new Error(`${name} is not a package name`);
  if (!versionParts(from) || !versionParts(to))
    throw new Error(`${name}: both versions must be plain (1.2.3)`);
  const output = await run('npm', [
    'diff',
    `--diff=${name}@${from}`,
    `--diff=${name}@${to}`,
    '--diff-name-only',
  ]);
  return output
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
}

/** Whether a published file is a document, a type declaration, a source map or a licence or readme file. */
function notRunning(file) {
  const base = file.slice(file.lastIndexOf('/') + 1);
  const dot = base.lastIndexOf('.');
  const ending = dot > 0 ? base.slice(dot) : '';
  return (NOTICE_NAME.test(base) && NOTICE_ENDING.test(ending)) || NOT_RUNNING_ENDING.test(base);
}

/** Whether a published file is one of the package's own tests, by its folder or its name. */
const ownTest = (file) => TEST_FOLDER.test(file) || TEST_NAME.test(file);

/**
 * Splits files into code the service runs and the rest, and names the package's own test files among the running.
 * @param {string[]} files - Paths inside a package.
 * @returns {{ running: string[], other: string[], ownTests: string[] }} The running files (own tests included) and
 *   the rest, each in the given order, and the running files that are the package's own tests.
 */
export function splitPublishedFiles(files) {
  const other = files.filter(notRunning);
  const running = files.filter((file) => !other.includes(file));
  return { running, other, ownTests: running.filter(ownTest) };
}
