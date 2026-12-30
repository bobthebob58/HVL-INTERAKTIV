/**
 * commentOnlyRepo — builds the throw-away git repositories of the tests of the comment-only proof tool.
 *
 * Why: the proof tool reads what git says changed since a base commit, so each test needs a repository of its own
 *      with a known first commit. Building it in code keeps the example beside the test that changes it.
 * Spec: DOC-016
 * Invariants:
 *   - Every repository, and every clone of one, lives in a folder of its own under the OS temp directory and is
 *     removed by `removeCommentOnlyRepos()`. A repository holds FILES in one commit, which is the base. The proof
 *     compares the base with the last commit, so a test commits each change it wants compared.
 *   - git runs without the location variables a calling hook sets, so the test's repository is never mistaken for
 *     the one the tests run in; the repository reads file modes, so a change of mode shows as one.
 *   - A test file that imports this helper has 60 seconds for each test: many of them start git about twenty times,
 *     and each start waits when the machine is busy.
 * Collaborators: git; the commentOnly*.test.mjs files that build a repository.
 * Tests: this helper is exercised by every test of the proof tool that builds a repository:
 *   tools/doc-lint/test/commentOnly.test.mjs, commentOnlyEdges.test.mjs, commentOnlyGit.test.mjs,
 *   commentOnlyGitErrors.test.mjs, commentOnlyAllow.test.mjs,
 *   commentOnlyMessage.test.mjs, commentOnlyData.test.mjs, commentOnlyFixtures.test.mjs, commentOnlyReadDocs.test.mjs,
 *   commentOnlyProjects.test.mjs, commentOnlyAllowance.test.mjs, commentOnlyMigrations.test.mjs,
 *   commentOnlyOutput.test.mjs, commentOnlyBase.test.mjs and commentOnlyBaseSettings.test.mjs, all in
 *   tools/doc-lint/test/.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { vi } from 'vitest';

// WHY: Vitest's own limit of 5 seconds measures the machine here, not the tool: a test that starts git twenty times
// runs past it when each start takes a quarter of a second.
vi.setConfig({ testTimeout: 60_000 });

/** The build-history check's allowance list, which the proof lets shrink. */
export const ALLOWANCE = 'tools/doc-lint/build-history-allowance.json';

/** The TypeScript file of every repository: a JSDoc block, a line of code with a note, and two directives. */
export const CODE = [
  '/**',
  ' * The most a file may hold.',
  ' */',
  'export const LIMIT = 1024; // bytes',
  '',
  '// @ts-expect-error the old library has no types',
  "import old from 'old';",
  '// eslint-disable-next-line no-console -- the command line prints',
  'console.log(old, LIMIT);',
  '',
].join('\n');

/** The files of the base commit. */
export const FILES = {
  'src/limit.ts': CODE,
  'src/page.css': '/* The page. */\n.page { color: black; }\n',
  'README.md': '# Readme\n',
  [ALLOWANCE]: '{}\n',
  'data/extra.json': '{}\n',
};

const made = [];

// WHY: a git command started from a hook carries the outer repository's location in its environment; the test's
// own repository must not be mistaken for it.
const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));

/**
 * Runs git in a test repository.
 * @param {string} root - The repository's folder.
 * @param {...string} args - git's arguments.
 * @returns {string} git's output, trimmed.
 */
export const git = (root, ...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', env }).trim();

/**
 * Writes one file of a repository, with its folders.
 * @param {string} root - The repository's folder.
 * @param {string} path - The file, from the root.
 * @param {string} text - Its text.
 * @returns {void}
 */
export function write(root, path, text) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

/**
 * Commits the named files, or everything in the working tree when none is named.
 * @param {string} root - The repository's folder.
 * @param {...string} paths - The files to commit, from the root; none commits everything.
 * @returns {string} The new commit's hash.
 */
export function commit(root, ...paths) {
  git(root, 'add', ...(paths.length > 0 ? ['--', ...paths] : ['--all']));
  git(root, 'commit', '--quiet', '--no-verify', '--message', 'change');
  return git(root, 'rev-parse', 'HEAD');
}

/** Sets who commits, no signing, and file modes read, in a test repository. */
function configure(root) {
  git(root, 'config', 'user.name', 'Comment Test');
  git(root, 'config', 'user.email', 'comment-test@example.invalid');
  git(root, 'config', 'commit.gpgsign', 'false');
  git(root, 'config', 'core.fileMode', 'true');
}

/**
 * A new repository holding FILES in one commit, which is the base.
 * @returns {{root: string, base: string}} The repository's folder and the base commit's hash.
 */
export function repository() {
  const root = mkdtempSync(join(tmpdir(), 'comment-only-'));
  made.push(root);
  git(root, 'init', '--quiet');
  configure(root);
  Object.entries(FILES).forEach(([path, text]) => write(root, path, text));
  return { root, base: commit(root) };
}

/**
 * A clone of a test repository, with the same settings; its reflog starts at the clone.
 * @param {string} root - The repository to clone.
 * @returns {string} The clone's folder.
 */
export function cloneOf(root) {
  const copy = mkdtempSync(join(tmpdir(), 'comment-only-clone-'));
  made.push(copy);
  git(copy, 'clone', '--quiet', root, '.');
  configure(copy);
  return copy;
}

/**
 * Removes every repository made so far.
 * @returns {void}
 */
export function removeCommentOnlyRepos() {
  made.splice(0).forEach((root) => rmSync(root, { recursive: true, force: true }));
}
