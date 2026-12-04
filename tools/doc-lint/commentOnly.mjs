/**
 * commentOnly — proves that the last commit (HEAD) differs from a base commit only in comments: each changed source
 * file reduces to the same code at both commits.
 *
 * Why: a change that rewrites comments across many files is safe only when nothing else moved. Reading hundreds of
 *      diffs by eye cannot show that; comparing each file's code tokens can, and a change it proves to be
 *      comments only needs no new run of the test suites (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - It compares the base with HEAD as git stores them (./lib/gitChanges.mjs), never the working tree or the
 *     index, so it speaks for the commit that is pushed. It refuses to run while a tracked file has changes that
 *     are not committed, and when no file changed between the base and HEAD, since a pass would then prove
 *     nothing. Untracked files are not part of the commit and are not listed.
 *   - A modified source file passes when its code at the base and in HEAD is the same, comments that steer a tool
 *     counting as code; a test fixture must also keep its code on the same lines. Markdown that the server or a test
 *     reads as data is compared like code: only a note its readers drop may change. A document that code under
 *     apps/ or packages/ may read fails, naming that code; other documents are listed by name. The build-history
 *     check's allowance list, and each file named with `--allow`, is allowed and listed when the proof has no reader
 *     for it; a file it can read is always compared (./lib/changeVerdicts.mjs).
 *   - Anything else fails: an added or deleted file (a rename is both), a changed file mode, a symbolic link, a
 *     submodule pointer, a file that is not UTF-8 text, JSON, an image, a kind without a reader.
 * Usage:
 *   npm run check:comment-only -- --base <commit> [--allow <path>]...
 *     Lists each problem and exits 1, or lists the changed documents and prints a summary and exits 0. `--allow`
 *     names a file that the change may touch without comparing, such as tools/doc-lint/pointerRecord.json or
 *     docs/site/index.html when a reworded comment is written there too; a leading ./ is dropped, a value ending in
 *     / allows the whole folder, and a value that matches no changed file is named in the output. It may be given
 *     more than once. Uncommitted changes, nothing changed, a file name that is not UTF-8 and any failure of git
 *     print one line that starts with ✗ and exit 1; a missing or wrong base, an `--allow` without a path or an
 *     unknown argument exits 2 with the usage.
 * Collaborators: ./lib/gitChanges.mjs (what changed), ./lib/gitObjects.mjs (the files themselves),
 *   ./lib/changeVerdicts.mjs (each change), ./lib/documentReaders.mjs (documents that code reads).
 * Tests: tools/doc-lint/test/commentOnly.test.mjs, tools/doc-lint/test/commentOnlyEdges.test.mjs,
 *   tools/doc-lint/test/commentOnlyGit.test.mjs, tools/doc-lint/test/commentOnlyGitErrors.test.mjs,
 *   tools/doc-lint/test/commentOnlyData.test.mjs, tools/doc-lint/test/commentOnlyAllow.test.mjs,
 *   tools/doc-lint/test/commentOnlyMessage.test.mjs, tools/doc-lint/test/commentOnlyFixtures.test.mjs,
 *   tools/doc-lint/test/commentOnlyReadDocs.test.mjs
 */
import { fileURLToPath } from 'node:url';
import { allowRules, compared, kindOf, modeProblem, sortChange } from './lib/changeVerdicts.mjs';
import { documentReaders } from './lib/documentReaders.mjs';
import { changedFiles, refuseUncommitted, resolveCommit } from './lib/gitChanges.mjs';
import { blobsOf, headFiles } from './lib/gitObjects.mjs';
import { ArgumentError, GitRefusal } from './lib/gitRun.mjs';

/** The build-history check's allowance list, which a comment clean-up lowers in the same change. */
export const ALLOWANCE_FILE = 'tools/doc-lint/build-history-allowance.json';
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const USAGE = 'usage: npm run check:comment-only -- --base <commit> [--allow <path>]...';

/** The changed documents that code may read, found only when a document changed. */
function readersOfDocuments(root, changes) {
  const documents = changes.filter((change) => !modeProblem(change) && kindOf(change.path) === 'document');
  if (documents.length === 0) return new Map();
  return documentReaders(documents, headFiles(root), (ids) => blobsOf(root, ids));
}

/**
 * Checks that every change between a base commit and HEAD is a change of comments only.
 * @param {{root: string, base: string, allowedData?: string[]}} options - The repository's folder, the base commit,
 *   and data files or folders (repository-relative; a folder ends in /) that the change may touch besides the
 *   allowance list.
 * @returns {{problems: {file: string, problem: string}[], documents: string[], compared: number,
 *   allowed: string[], unmatched: string[]}} The problems, the documents that changed, how many files were
 *   compared, the changed files that were allowed without comparing, and the `--allow` values that matched none.
 * @throws {ArgumentError} When the base names no commit.
 * @throws {GitRefusal} When a tracked file has uncommitted changes, no file changed, git gives a name that is not
 *   UTF-8, or git fails.
 */
export function commentOnlyProblems({ root, base, allowedData = [] }) {
  const commit = resolveCommit(root, base);
  refuseUncommitted(root);
  const changes = changedFiles(root, commit);
  if (changes.length === 0) {
    throw new GitRefusal(
      `✗ no file changed between --base ${base} and HEAD: the proof has nothing to compare. Run it where the ` +
        "step's commits are, with --base set to the commit the step started from",
    );
  }
  const allows = allowRules(allowedData);
  const everyAllow = [...allows, ...allowRules([ALLOWANCE_FILE])];
  const readersOf = readersOfDocuments(root, changes);
  const verdicts = changes.map((change) => ({ change, ...sortChange(change, everyAllow, readersOf) }));
  const toCompare = verdicts.filter((verdict) => verdict.compare);
  const blobs = blobsOf(
    root,
    toCompare.flatMap(({ change }) => [change.oldId, change.newId]),
  );
  const result = { problems: [], documents: [], compared: toCompare.length, allowed: [], unmatched: [] };
  for (const { change, document, allowed, problem, compare } of verdicts) {
    const found = compare ? compared(change, compare, blobs) : problem;
    if (document !== undefined) result.documents.push(document);
    if (allowed !== undefined) result.allowed.push(allowed);
    if (found !== undefined) result.problems.push({ file: change.path, problem: found });
  }
  result.unmatched = allows
    .filter((allow) => !changes.some((change) => allow.covers(change.path)))
    .map((allow) => allow.value);
  return result;
}

/** The base and the allowed paths from the arguments, or the reason they cannot be read. */
function optionsOf(argv) {
  const options = { base: undefined, allow: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const [name, joined] = argv[index].startsWith('--') ? argv[index].split(/=(.*)/s) : [argv[index]];
    if (name !== '--base' && name !== '--allow') return { error: `✗ unknown argument: ${argv[index]}` };
    const value = joined ?? argv[++index];
    if (name === '--base') options.base = value;
    else if (value === undefined || value.replace(/^(?:\.\/)+/, '') === '' || value.startsWith('-'))
      return { error: '✗ --allow needs a path' };
    else options.allow.push(value);
  }
  return options.base === undefined ? { error: '✗ --base is missing' } : options;
}

/**
 * Runs the proof.
 * @param {string[]} argv - The arguments after the script.
 * @param {string} [root] - The repository's folder.
 * @param {(line: string) => void} [print] - Where the lines go.
 * @returns {number} 0 when the change is comments only, 1 when it is not or the proof cannot run, 2 when the
 *   arguments are wrong.
 */
export function main(argv, root = ROOT, print = console.log) {
  const options = optionsOf(argv);
  let result;
  try {
    if (options.error !== undefined) throw new ArgumentError(options.error);
    result = commentOnlyProblems({ root, base: options.base, allowedData: options.allow });
  } catch (error) {
    if (!(error instanceof ArgumentError || error instanceof GitRefusal)) throw error;
    print(error.message);
    if (error instanceof GitRefusal) return 1;
    print(USAGE);
    return 2;
  }
  result.problems.forEach(({ file, problem }) => print(`✗ ${file}: ${problem}`));
  result.unmatched.forEach((value) => print(`  --allow ${value} matched no changed file`));
  if (result.problems.length > 0) return 1;
  if (result.allowed.length > 0) print(`  allowed without comparing: ${result.allowed.join(', ')}`);
  if (result.documents.length > 0) print(`  documents changed: ${result.documents.join(', ')}`);
  print(
    `✓ comment-only: ${result.compared} source files compared, ${result.documents.length} documents changed`,
  );
  return 0;
}

// WHY: the exit code is set and the process ends by itself, so a long list sent to a slow pipe is not cut short.
if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
