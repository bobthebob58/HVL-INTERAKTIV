/**
 * commentOnly — proves that the last commit (HEAD) differs from a base commit only in comments: each changed source
 * file reduces to the same code at both commits.
 *
 * Why: a change that rewrites comments across many files is safe only when nothing else moved. Reading hundreds of
 *      diffs by eye cannot show that; comparing each file's code tokens can, and a change it proves to be
 *      comments only needs no new run of the slow test suites (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - It compares the base with HEAD as git stores them (./lib/gitChanges.mjs), never the working tree or the
 *     index, so it speaks for the commit that is pushed. It refuses to run while a tracked file has changes that
 *     are not committed, and when no file changed between the base and HEAD, since a pass would then prove
 *     nothing. Untracked files are not part of the commit and are not listed.
 *   - A modified source file passes when its code at the base and in HEAD is the same, comments that steer a tool
 *     counting as code; a test fixture and YAML under content/ must also keep their code on the same lines. Markdown
 *     that the server or a test reads as data is compared like code: only a note its readers drop may change. Other
 *     documents are listed by name. A database migration fails whatever changed in it. The build-history check's
 *     allowance list passes only when it shrank, and each file named with `--allow` is allowed and listed when the
 *     proof has no reader for it; a file it can read is always compared (./lib/changeVerdicts.mjs).
 *   - Anything else fails: an added or deleted file (a rename is both), a changed file mode, a symbolic link, a
 *     submodule pointer, a file that is not UTF-8 text, JSON, an image, a kind without a reader.
 *   - A pass names the tests the change may still affect: each changed document with the code under apps/ or
 *     packages/ that names it (./lib/documentReaders.mjs), and the unit-test projects of the changed files
 *     (./lib/testProjects.mjs). A few unit tests read comments or documents as text, so a step runs these.
 *   - Every file name, project name and argument it prints has its control characters written out
 *     (./lib/visibleText.mjs), so a name cannot split a line or print a line of its own.
 * Usage:
 *   npm run check:comment-only -- --base <commit> [--allow <path>]...
 *     Lists each problem and exits 1. Otherwise it lists the allowance list when it shrank, the allowed files and the
 *     changed documents, prints a summary line that starts with ✓, then the heading "Code that names these documents
 *     (run its tests):" with one line per document that code names, and "Run the unit tests of: …", and exits 0.
 *     `--allow` names a file that the change may touch without comparing, such as tools/doc-lint/pointerRecord.json or
 *     docs/site/index.html when a reworded comment is written there too; a leading ./ is dropped, a value ending in /
 *     allows the whole folder, and a value that matches no changed file is named in the output. It may be repeated.
 *     Uncommitted changes, nothing changed, a file name that is not UTF-8 and any failure of git print one line that
 *     starts with ✗ and exit 1; a missing, repeated or wrong base (one git names only with a warning included), an
 *     `--allow` without a path or an unknown argument exits 2 with the usage.
 *   It runs when node is started with this file, by whatever path, a symbolic link included.
 * Known limits:
 *   - The proof runs from the commit it judges, so a change to its own files (this file and the ./lib files it
 *     imports) is judged by the code that same change makes, and a fault in that code could pass the change. The
 *     `tools` unit tests hold this: they test the proof's code, a comment-only step runs them whatever the proof
 *     prints (docs/EVALUATOR-GUIDE.md §5.2), and GitHub runs every suite.
 *   - A document whose name the code builds from pieces or a pattern, reads by listing its folder, or names only by a
 *     bare file name such as README.md while the folder comes from a module it imports, is not found among the
 *     readers; its tests run on GitHub.
 * Collaborators: ./lib/gitChanges.mjs (what changed), ./lib/gitObjects.mjs (the files, and the read function handed to
 *   documentReaders and testProjects), ./lib/changeVerdicts.mjs (each change), ./lib/documentReaders.mjs (documents
 *   that code names), ./lib/testProjects.mjs (the unit-test projects), ./lib/visibleText.mjs (names on one line),
 *   ./lib/gitRun.mjs (ArgumentError and GitRefusal, which decide exit 2 or 1).
 * Tests: the tools/doc-lint/test/commentOnly*.test.mjs files.
 */
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { allowRules, compared, kindOf, modeProblem, sortChange } from './lib/changeVerdicts.mjs';
import { documentReaders } from './lib/documentReaders.mjs';
import { changedFiles, refuseUncommitted, resolveCommit } from './lib/gitChanges.mjs';
import { blobsOf, headFiles } from './lib/gitObjects.mjs';
import { ArgumentError, GitRefusal } from './lib/gitRun.mjs';
import { unitTestProjects } from './lib/testProjects.mjs';
import { visible } from './lib/visibleText.mjs';

/** The build-history check's allowance list, which the proof lets only shrink. */
export { ALLOWANCE_FILE } from './lib/changeVerdicts.mjs';
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const USAGE = 'usage: npm run check:comment-only -- --base <commit> [--allow <path>]...';
/** The id git gives the side of a change where the file is absent. */
const ABSENT_ID = /^0+$/;

/** The tests a change may still affect: the code that names each changed document, and the unit-test projects. */
function testsToRun(root, changes) {
  const files = headFiles(root);
  const read = (ids) => blobsOf(root, ids);
  const documents = changes.filter((change) => !modeProblem(change) && kindOf(change.path) === 'document');
  const named = documents.length === 0 ? new Map() : documentReaders(documents, files, read);
  const readers = documents
    .filter(({ path }) => named.has(path))
    .map(({ path }) => ({ document: path, code: named.get(path) }));
  return {
    readers,
    projects: unitTestProjects(
      changes.map(({ path }) => path),
      files,
      read,
    ),
  };
}

/**
 * Checks that every change between a base commit and HEAD is a change of comments only.
 * @param {{root: string, base: string, allowedData?: string[]}} options - The repository's folder, the base commit,
 *   and data files or folders (repository-relative; a folder ends in /) that the change may touch.
 * @returns {{problems: {file: string, problem: string}[], documents: string[], readers: {document: string,
 *   code: string[]}[], projects: string[], compared: number, allowed: string[], shrank: string[],
 *   unmatched: string[]}} The problems; the documents that changed, and those that code names with that code; the
 *   unit-test projects of the changed files; how many source files were compared; the changed files allowed without
 *   comparing; the allowance list when it changed and only shrank; and the `--allow` values that matched none.
 * @throws {ArgumentError} When the base names no commit, or git names it only with a warning about it.
 * @throws {GitRefusal} When a tracked file has uncommitted changes, no file changed, git gives a name that is not
 *   UTF-8, or git fails.
 */
export function commentOnlyProblems({ root, base, allowedData = [] }) {
  const commit = resolveCommit(root, base);
  refuseUncommitted(root);
  const changes = changedFiles(root, commit);
  if (changes.length === 0) {
    throw new GitRefusal(
      `✗ no file changed between --base ${visible(base)} and HEAD: the proof has nothing to compare. ` +
        "Run it where the step's commits are, with --base set to the commit the step started from",
    );
  }
  const allows = allowRules(allowedData);
  const verdicts = changes.map((change) => ({ change, ...sortChange(change, allows) }));
  const ids = verdicts
    .filter((verdict) => verdict.compare)
    .flatMap(({ change }) => [change.oldId, change.newId]);
  const blobs = blobsOf(
    root,
    ids.filter((id) => !ABSENT_ID.test(id)),
  );
  const result = { problems: [], documents: [], compared: 0, allowed: [], shrank: [], unmatched: [] };
  for (const { change, document, allowed, problem, compare } of verdicts) {
    const found = compare ? compared(change, compare, blobs) : problem;
    if (document !== undefined) result.documents.push(document);
    if (allowed !== undefined) result.allowed.push(allowed);
    if (compare === 'allowance' && found === undefined) result.shrank.push(change.path);
    else if (compare !== undefined && compare !== 'allowance') result.compared += 1;
    if (found !== undefined) result.problems.push({ file: change.path, problem: found });
  }
  result.unmatched = allows
    .filter((allow) => !changes.some((change) => allow.covers(change.path)))
    .map((allow) => allow.value);
  return { ...result, ...testsToRun(root, changes) };
}

/** The base and the allowed paths from the arguments, or the reason they cannot be read. */
function optionsOf(argv) {
  const options = { base: undefined, allow: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const [name, joined] = argv[index].startsWith('--') ? argv[index].split(/=(.*)/s) : [argv[index]];
    if (name !== '--base' && name !== '--allow')
      return { error: `✗ unknown argument: ${visible(argv[index])}` };
    const value = joined ?? argv[++index];
    if (name === '--base' && options.base !== undefined) return { error: '✗ --base is given twice' };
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
  const names = (paths) => paths.map(visible).join(', ');
  result.problems.forEach(({ file, problem }) => print(`✗ ${visible(file)}: ${problem}`));
  result.unmatched.forEach((value) => print(`  --allow ${visible(value)} matched no changed file`));
  if (result.problems.length > 0) return 1;
  if (result.shrank.length > 0) print(`  the allowance list only shrank: ${names(result.shrank)}`);
  if (result.allowed.length > 0) print(`  allowed without comparing: ${names(result.allowed)}`);
  if (result.documents.length > 0) print(`  documents changed: ${names(result.documents)}`);
  print(
    `✓ comment-only: ${result.compared} source files compared, ${result.documents.length} documents changed`,
  );
  if (result.readers.length > 0) print('Code that names these documents (run its tests):');
  result.readers.forEach(({ document, code }) => print(`  ${visible(document)}: ${names(code)}`));
  if (result.projects.length > 0) print(`Run the unit tests of: ${names(result.projects)}`);
  return 0;
}

/** Whether node was started with this file: the real paths are compared, as the path given may pass a link. */
function startedAsScript() {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

// WHY: the exit code is set and the process ends by itself, so a long list sent to a slow pipe is not cut short.
if (startedAsScript()) process.exitCode = main(process.argv.slice(2));
