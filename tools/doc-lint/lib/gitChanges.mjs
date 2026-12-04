/**
 * gitChanges — what git says changed in a repository since a base commit: each changed file with its status and
 * its file mode before and after, and the file's text at the base.
 *
 * Why: the comment-only proof compares each changed file with its text at a base commit. It must see every change
 *      git sees, committed or not, tracked or not, and also a change that leaves the text alone, such as a file
 *      that becomes executable (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - The changes are those of `git diff --raw -z <base>` (the base against the working tree, so committed and
 *     uncommitted changes both count) and the untracked files git does not ignore, which count as added.
 *   - git is run with its arguments as an array, never through a shell, without the location variables a calling
 *     hook sets, and a base must name a commit; a base that starts with a dash is refused before git sees it.
 * Collaborators: git; ../commentOnly.mjs (the only caller).
 * Tests: tools/doc-lint/test/commentOnly.test.mjs, tools/doc-lint/test/commentOnlyEdges.test.mjs
 */
import { execFileSync } from 'node:child_process';

/** The variables that tell git where a repository is; a calling hook sets them for its own repository. */
const LOCATION = [
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_INDEX_FILE',
  'GIT_COMMON_DIR',
  'GIT_OBJECT_DIRECTORY',
  'GIT_PREFIX',
];

// WHY: the repository is the one at `root`; a location that git inherits from a calling hook would point elsewhere.
const gitEnv = () =>
  Object.fromEntries(Object.entries(process.env).filter(([name]) => !LOCATION.includes(name)));

/**
 * Runs git in a repository and gives its output.
 * @param {string} root - The repository's folder.
 * @param {string[]} args - git's arguments.
 * @returns {string} What git printed.
 */
export const git = (root, args) =>
  execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    env: gitEnv(),
    maxBuffer: 1 << 28,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

/**
 * The full name of the commit a base names.
 * @param {string} root - The repository's folder.
 * @param {string} base - A commit, branch or tag.
 * @returns {string} The commit's full hash.
 * @throws {Error} When the base names no commit.
 */
export function resolveBase(root, base) {
  const refused = new Error(`✗ --base ${base} does not name a commit`);
  // SECURITY: a value that starts with a dash would reach git as an option, not as a name.
  if (typeof base !== 'string' || base === '' || base.startsWith('-')) throw refused;
  try {
    return git(root, ['rev-parse', '--verify', '--quiet', `${base}^{commit}`]).trim();
  } catch {
    throw refused;
  }
}

/**
 * The files changed since a commit, sorted by path.
 * @param {string} root - The repository's folder.
 * @param {string} commit - The base commit's full hash.
 * @returns {{status: string, path: string, from?: string, oldMode?: string, newMode?: string}[]} One entry per
 *   change: git's status letter, the path, the old path of a rename or copy, and the modes before and after (none
 *   for an untracked file).
 */
export function changedFiles(root, commit) {
  const fields = git(root, ['diff', '--raw', '-z', '--no-abbrev', commit]).split('\0');
  const changes = [];
  for (let index = 0; index + 1 < fields.length;) {
    const [oldMode, newMode, , , status] = fields[index].slice(1).split(' ');
    const twoPaths = /^[RC]/.test(status);
    const paths = twoPaths
      ? { from: fields[index + 1], path: fields[index + 2] }
      : { path: fields[index + 1] };
    changes.push({ status: status[0], oldMode, newMode, ...paths });
    index += twoPaths ? 3 : 2;
  }
  const untracked = git(root, ['ls-files', '--others', '--exclude-standard', '-z']).split('\0');
  untracked.filter(Boolean).forEach((path) => changes.push({ status: 'A', path }));
  return changes.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

/**
 * A file's text at a commit.
 * @param {string} root - The repository's folder.
 * @param {string} commit - The commit's full hash.
 * @param {string} path - The file, from the repository's root.
 * @returns {string} Its text.
 */
export const textAt = (root, commit, path) => git(root, ['show', `${commit}:${path}`]);
