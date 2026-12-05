/**
 * gitChanges — what git says changed between a base commit and the last commit (HEAD), read from git's objects:
 * each changed file with its status, its file modes and the ids of its contents.
 *
 * Why: the comment-only proof speaks for the commit that will be pushed. Reading the working tree instead would let
 *      a change that is staged or committed, but no longer in the working tree, pass unseen, and git's own view of
 *      the working tree can be told to look away (assume-unchanged, skip-worktree, a trusted file time). Comparing
 *      two commits from git's objects avoids all of that (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - The changes are those of `git diff --raw -z --no-abbrev --no-renames --ignore-submodules=none <base> HEAD`: a
 *     rename is a deletion and an addition, and a moved submodule pointer is listed whatever .gitmodules or the
 *     settings say. Untracked files are not part of a commit and are not listed.
 *   - `refuseUncommitted` refuses while a tracked file has changes that are not committed, staged or not, so a
 *     person never takes the result for the working tree they see. A staged rename is named by its new name.
 *   - A file name that is not valid UTF-8 is a `GitRefusal`, as is any failure of git (./gitRun.mjs). A base that
 *     names no commit is an `ArgumentError` whatever code git exits with, a reflog entry past the end included. So
 *     is a base git names only with a warning about it, such as a reflog date older than the reflog (git then takes
 *     the oldest entry, which in a clone is the commit cloned) or a name that is both a branch and a tag: the commit
 *     git takes may not be the one meant, and commits after the true base would be left out of the comparison. git
 *     is told to warn about a name two refs share (`-c core.warnAmbiguousRefs=true`), so no config file or variable
 *     can silence that warning. Only git's own words about the base count: a line git also writes when it names
 *     HEAD, such as a warning about a setting that is out of date, neither refuses a good base nor turns a wrong one
 *     into a failure of git. The message writes the base's control characters out (./visibleText.mjs), so a value
 *     with a line break cannot print a line of its own.
 *   - SECURITY: a base that starts with a dash is refused before git sees it, so it cannot reach git as an option.
 * Collaborators: ./gitRun.mjs (running git), ./visibleText.mjs (the base in a message); ../commentOnly.mjs (the
 *   only caller).
 * Tests: tools/doc-lint/test/commentOnlyGit.test.mjs, tools/doc-lint/test/commentOnlyGitErrors.test.mjs,
 *   tools/doc-lint/test/commentOnly.test.mjs, tools/doc-lint/test/commentOnlyEdges.test.mjs,
 *   tools/doc-lint/test/commentOnlyOutput.test.mjs, tools/doc-lint/test/commentOnlyBase.test.mjs,
 *   tools/doc-lint/test/commentOnlyBaseSettings.test.mjs
 */
import {
  ArgumentError,
  GitRefusal,
  git,
  gitWithWarning,
  shownName,
  splitFields,
  utf8Text,
} from './gitRun.mjs';
import { visible } from './visibleText.mjs';

/** The lines of what git wrote as its error output. */
const linesOf = (text) => text.split('\n').filter((line) => line !== '');

/**
 * Asks git for the commit a name gives, with git's warning about a name that two refs share switched on whatever the
 * config files and the GIT_CONFIG variables say.
 */
const named = (root, target, quiet = []) =>
  gitWithWarning(root, ['rev-parse', '--verify', ...quiet, `${target}^{commit}`], {
    settings: ['core.warnAmbiguousRefs=true'],
  });

/**
 * The lines of git's error output that are git's own words about the name it was given. git writes some lines
 * whatever name it is given, such as a warning about a setting that is out of date; a line it also writes when it
 * names HEAD says nothing about the base and is left out. HEAD is named only when git wrote something.
 */
function ownWords(root, text) {
  const lines = linesOf(text);
  if (lines.length === 0) return lines;
  const usual = new Set(linesOf(named(root, 'HEAD').warning));
  return lines.filter((line) => !usual.has(line));
}

/**
 * The full name of the commit a name gives.
 * @param {string} root - The repository's folder.
 * @param {string} name - A commit, branch or tag.
 * @returns {string} The commit's full hash.
 * @throws {ArgumentError} When the name gives no commit (git exits 1, or exits saying nothing of its own), or git
 *   warns about the name while it names one.
 * @throws {GitRefusal} When git fails for another reason, such as a folder that is no repository.
 */
export function resolveCommit(root, name) {
  const refused = new ArgumentError(`✗ --base ${visible(String(name))} does not name a commit`);
  // SECURITY: a value that starts with a dash would reach git as an option, not as a name.
  if (typeof name !== 'string' || name === '' || name.startsWith('-')) throw refused;
  try {
    named(root, name, ['--quiet']);
  } catch (error) {
    // WHY: with --quiet, git refuses a name that gives no commit with exit 1, at times with an error line (a tree
    // given for a commit), or with exit 128 and no words of its own (a reflog entry past the end). A failure of git
    // itself says why in words of its own, and the message names the first of them.
    if (error.status === 1) throw refused;
    const said = ownWords(root, error.stderr ?? '');
    if (typeof error.status === 'number' && said.length === 0) throw refused;
    if (said.length > 0) error.message = `✗ git rev-parse failed: ${visible(said[0])}`;
    throw error;
  }
  // WHY: --quiet also keeps back the warning git gives when it takes a commit that may not be the one meant.
  const { output, warning } = named(root, name);
  const said = ownWords(root, warning);
  if (said.length > 0) {
    throw new ArgumentError(
      `✗ --base ${visible(name)} is not certain, give the commit's hash; git warns: ${visible(said[0])}`,
    );
  }
  return output.toString('utf8').trim();
}

/**
 * Refuses to go on while a tracked file has changes that are not committed, staged or not.
 * @param {string} root - The repository's folder.
 * @returns {void}
 * @throws {GitRefusal} Naming up to three such files.
 */
export function refuseUncommitted(root) {
  const args = ['status', '--porcelain=v1', '-z', '--untracked-files=no', '--ignore-submodules=none'];
  const fields = splitFields(git(root, args));
  const names = [];
  for (let index = 0; index < fields.length; index += 1) {
    names.push(shownName(fields[index].subarray(3)));
    // WHY: a rename or copy is followed by the name it came from, which is not a change of its own.
    if (/[RC]/.test(fields[index].subarray(0, 2).toString('latin1'))) index += 1;
  }
  if (names.length === 0) return;
  const more = names.length > 3 ? ` and ${names.length - 3} more` : '';
  throw new GitRefusal(
    `✗ uncommitted changes in ${names.slice(0, 3).join(', ')}${more}: the proof compares the base with the last ` +
      'commit, so commit them or set them aside, then run it again',
  );
}

/**
 * The files changed between a commit and HEAD, sorted by path.
 * @param {string} root - The repository's folder.
 * @param {string} commit - The base commit's full hash.
 * @returns {{status: string, path: string, oldMode: string, newMode: string, oldId: string, newId: string}[]} One
 *   entry per change: git's status letter (A, D, M or T), the path, and the mode and content id on each side
 *   (`000000` and a zero id on the side where the file is absent).
 * @throws {GitRefusal} When git fails or gives a name that is not valid UTF-8.
 */
export function changedFiles(root, commit) {
  const args = ['diff', '--raw', '-z', '--no-abbrev', '--no-renames', '--no-relative', '--no-ext-diff'];
  const fields = splitFields(git(root, [...args, '--ignore-submodules=none', commit, 'HEAD', '--']));
  const changes = [];
  for (let index = 0; index + 1 < fields.length; index += 2) {
    const [oldMode, newMode, oldId, newId, status] = fields[index].toString('latin1').slice(1).split(' ');
    const path = utf8Text(fields[index + 1]);
    if (path === undefined) {
      throw new GitRefusal(
        `✗ a file name git gives is not valid UTF-8 (${shownName(fields[index + 1])}): rename the file, then ` +
          'run the proof again',
      );
    }
    changes.push({ status: status[0], path, oldMode, newMode, oldId, newId });
  }
  return changes.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}
