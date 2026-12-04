/**
 * commentOnly — proves that a change since a base commit touched only comments: each changed source file reduces to
 * the same code before and after.
 *
 * Why: a change that rewrites comments across many files is safe only when nothing else moved. Reading hundreds of
 *      diffs by eye cannot show that; comparing each file's code tokens can, and a change it proves to be
 *      comments only needs no new run of the test suites (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - The changed files are those git reports against the base (./lib/gitChanges.mjs): committed, uncommitted and
 *     untracked ones alike.
 *   - A modified file with a reader (./lib/sourceComments.mjs) passes when its code tokens at the base and now are
 *     equal, comments that steer a tool among them, and its file mode is the same regular-file mode. A Markdown
 *     file is listed as a document. The build-history check's allowance list, and each data file named with
 *     `--allow`, is allowed and listed. Anything else (an added, deleted, renamed or copied file, a changed mode,
 *     a link, JSON, an image, a kind without a reader) is a problem.
 * Usage:
 *   npm run check:comment-only -- --base <commit> [--allow <path>]...
 *     Lists each problem and exits 1, or prints a summary and exits 0. `--allow` names a file that the change may
 *     touch without comparing, such as tools/doc-lint/pointerRecord.json or docs/site/index.html when a reworded
 *     comment is written there too; it may be given more than once. A missing or wrong base, an `--allow` without
 *     a path or an unknown argument exits 2 with the usage.
 * Collaborators: ./lib/gitChanges.mjs (what changed), ./lib/sourceComments.mjs (the code of a file).
 * Tests: tools/doc-lint/test/commentOnly.test.mjs, tools/doc-lint/test/commentOnlyEdges.test.mjs
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { changedFiles, resolveBase, textAt } from './lib/gitChanges.mjs';
import { codeTokenLinesOf } from './lib/sourceComments.mjs';

/** The build-history check's allowance list, which a comment clean-up lowers in the same change. */
export const ALLOWANCE_FILE = 'tools/doc-lint/build-history-allowance.json';
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const USAGE = 'usage: npm run check:comment-only -- --base <commit> [--allow <path>]...';
const STATUS_WORDS = { A: 'added', D: 'deleted', M: 'modified', T: 'changed in type', U: 'unmerged' };
const REGULAR_FILE = new Set(['100644', '100755']);
const SHOWN = 100;

/** A token as a problem shows it: quoted without its line-break mark, and cut short when long. */
function shown(token) {
  if (token === undefined) return 'the end of the file';
  const text = token.replace(/^\n/, '');
  return `«${text.length > SHOWN ? `${text.slice(0, SHOWN)}…` : text}»`;
}

/** Where two token lists first differ, said in words; undefined when they are equal. */
function firstDifference(before, after) {
  const length = Math.max(before.length, after.length);
  for (let index = 0; index < length; index += 1) {
    const [was, is] = [before[index]?.text, after[index]?.text];
    if (was === is) continue;
    const near = `the code differs near line ${(after[index] ?? before[index]).line}`;
    if (was?.replace(/^\n/, '') !== is?.replace(/^\n/, ''))
      return `${near}: ${shown(was)} became ${shown(is)}`;
    return `${near}: a line break was ${is.startsWith('\n') ? 'added' : 'removed'} before ${shown(is)}`;
  }
  return undefined;
}

/** What the tool makes of one change: a document, allowed, a compared source file, or a problem. */
function verdict(root, commit, change, allowed) {
  const paths = [change.from, change.path].filter(Boolean);
  if (paths.every((path) => path.endsWith('.md'))) return { document: change.path };
  if (paths.every((path) => allowed.has(path))) return { allowed: change.path };
  if (change.status === 'M' && change.oldMode !== change.newMode) {
    return {
      problem: `mode changed from ${change.oldMode} to ${change.newMode}: not proven to be comments only`,
    };
  }
  if (change.status === 'M' && !REGULAR_FILE.has(change.newMode)) {
    return { problem: `not a regular file (mode ${change.newMode}): not proven to be comments only` };
  }
  if (change.status === 'M') {
    const before = codeTokenLinesOf(change.path, textAt(root, commit, change.path));
    if (before !== null) {
      const after = codeTokenLinesOf(change.path, readFileSync(join(root, change.path), 'utf8'));
      return { compared: true, problem: firstDifference(before, after) };
    }
  }
  const how = change.from ? `${change.status === 'R' ? 'renamed' : 'copied'} from ${change.from}` : undefined;
  return { problem: `${how ?? STATUS_WORDS[change.status] ?? 'changed'}: not proven to be comments only` };
}

/**
 * Checks that every change since a base commit is a change of comments only.
 * @param {{root: string, base: string, allowedData?: string[]}} options - The repository's folder, the base commit,
 *   and data files (repository-relative) that the change may touch besides the allowance list.
 * @returns {{problems: {file: string, problem: string}[], documents: string[], compared: number,
 *   allowed: string[]}} The problems, the Markdown documents that changed, how many source files were compared,
 *   and the changed files that were allowed without comparing.
 * @throws {Error} When the base names no commit.
 */
export function commentOnlyProblems({ root, base, allowedData = [] }) {
  const commit = resolveBase(root, base);
  const allowedPaths = new Set([ALLOWANCE_FILE, ...allowedData]);
  const result = { problems: [], documents: [], compared: 0, allowed: [] };
  for (const change of changedFiles(root, commit)) {
    const { document, allowed, compared, problem } = verdict(root, commit, change, allowedPaths);
    if (document !== undefined) result.documents.push(document);
    if (allowed !== undefined) result.allowed.push(allowed);
    if (compared) result.compared += 1;
    if (problem !== undefined) result.problems.push({ file: change.path, problem });
  }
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
    else if (value === undefined || value === '' || value.startsWith('-'))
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
 * @returns {number} 0 when the change is comments only, 1 when it is not, 2 when the arguments are wrong.
 */
export function main(argv, root = ROOT, print = console.log) {
  const options = optionsOf(argv);
  let result;
  try {
    if (options.error !== undefined) throw new Error(options.error);
    result = commentOnlyProblems({ root, base: options.base, allowedData: options.allow });
  } catch (error) {
    if (!(error instanceof Error) || !error.message.startsWith('✗ ')) throw error;
    print(error.message);
    print(USAGE);
    return 2;
  }
  result.problems.forEach(({ file, problem }) => print(`✗ ${file}: ${problem}`));
  if (result.problems.length > 0) return 1;
  if (result.allowed.length > 0) print(`  allowed without comparing: ${result.allowed.join(', ')}`);
  print(
    `✓ comment-only: ${result.compared} source files compared, ${result.documents.length} documents changed`,
  );
  return 0;
}

// WHY: the exit code is set and the process ends by itself, so a long list sent to a slow pipe is not cut short.
if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
