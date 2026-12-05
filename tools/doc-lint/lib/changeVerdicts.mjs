/**
 * changeVerdicts — what the comment-only proof makes of one changed file: a document to list, a file allowed without
 * comparing, a problem, or two versions to compare, and the comparison itself.
 *
 * Why: the proof passes a change only when each file in it is shown to differ in comments alone. Sorting the changes
 *      and comparing two versions are one job, kept apart from reading git and from the command line (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - A file in a `prisma/migrations/` folder fails whatever changed in it, before any other rule and whatever
 *     `--allow` says: a migration that has run must never change, not even in its comments.
 *   - The build-history check's allowance list may only shrink (./allowanceRise.mjs): it passes when no count rose
 *     and no file or form appeared, and fails otherwise, whatever `--allow` says.
 *   - A modified file with a reader (./sourceComments.mjs) passes when its code pieces at the base and in HEAD are
 *     equal. In a test fixture (a file in any `fixtures/` folder), and in YAML under content/, whose loader reports
 *     problems by line, each piece must also stay on its line; when the reader gives no line numbers, such a changed
 *     file fails.
 *   - Markdown that code reads as data (./dataMarkdown.mjs) is compared by the text its readers use. Every other
 *     document is listed whatever its status (added, deleted or modified; a rename is both) and whatever its bytes,
 *     as the proof never reads it; the caller names the code that may read it. A document in a migrations folder, one
 *     that is not a regular file and one whose mode changed still fail.
 *   - A file of a kind without a reader that `--allow` names passes without comparing, added or deleted included,
 *     unless it is not a regular file or its mode changed.
 *   - Anything else fails: an added or deleted file (a rename is both), a changed file mode, a symbolic link, a
 *     submodule pointer, a file that is not UTF-8 text, a kind without a reader that `--allow` does not name.
 * Known limit: the proof runs from the commit it judges, so a change to this file, or to another of the proof's own
 *   files, is judged by the code that same change makes. The `tools` unit tests hold this: they test these verdicts,
 *   and a change under tools/ names them in the line of unit tests the proof prints, which a comment-only step runs.
 * Collaborators: ./sourceComments.mjs, ./dataMarkdown.mjs, ./codeDifference.mjs, ./allowanceRise.mjs, ./gitRun.mjs;
 *   ../commentOnly.mjs.
 * Tests: tools/doc-lint/test/commentOnly.test.mjs, tools/doc-lint/test/commentOnlyEdges.test.mjs,
 *   tools/doc-lint/test/commentOnlyFixtures.test.mjs, tools/doc-lint/test/commentOnlyReadDocs.test.mjs,
 *   tools/doc-lint/test/commentOnlyData.test.mjs, tools/doc-lint/test/commentOnlyAllow.test.mjs,
 *   tools/doc-lint/test/commentOnlyMigrations.test.mjs, tools/doc-lint/test/commentOnlyAllowance.test.mjs
 */
import { allowanceRise } from './allowanceRise.mjs';
import { firstDifference, firstMovedLine } from './codeDifference.mjs';
import { dataMarkdownView, markdownRole } from './dataMarkdown.mjs';
import { utf8Text } from './gitRun.mjs';
import { MIGRATION, codeTokenLinesOf } from './sourceComments.mjs';

/** The build-history check's allowance list, which a comment clean-up lowers in the same change. */
export const ALLOWANCE_FILE = 'tools/doc-lint/build-history-allowance.json';
const STATUS_WORDS = { A: 'added', D: 'deleted', M: 'modified', T: 'changed in type' };
const REGULAR_FILE = new Set(['100644', '100755']);
const SPECIAL_FILE = { 120000: 'a symbolic link', 160000: 'a submodule pointer' };
const ABSENT = '000000';
const UNPROVEN = 'not proven to be comments only';
const NEVER_CHANGES = 'a database migration that has run must never change, not even in its comments';
/** The files whose code must stay on its lines, and why. */
const PINNED_LINES = [
  { files: /(?:^|\/)fixtures\//, why: 'a test may pin the lines of a fixture' },
  { files: /^content\/.*\.ya?ml$/, why: 'the content loader reports problems by line' },
];

/**
 * How the proof reads a file: as code, as Markdown that code reads, as a document, or not at all.
 * @param {string} path - The file, from the repository's root.
 * @returns {'code' | 'data' | 'document' | 'unread'} Its kind.
 */
export function kindOf(path) {
  if (path.endsWith('.md')) return markdownRole(path) === 'data' ? 'data' : 'document';
  return codeTokenLinesOf(path, '') === null ? 'unread' : 'code';
}

/**
 * A change that fails before any text is read, because of its modes.
 * @param {{status: string, oldMode: string, newMode: string}} change - The change, as git gives it.
 * @returns {string | undefined} The problem, or undefined when the modes are those of plain files.
 */
export function modeProblem({ status, oldMode, newMode }) {
  const modes = [oldMode, newMode].filter((mode) => mode !== ABSENT);
  const special = modes.find((mode) => Object.hasOwn(SPECIAL_FILE, mode));
  if (special) return `${SPECIAL_FILE[special]} (mode ${special}): ${UNPROVEN}`;
  const odd = modes.find((mode) => !REGULAR_FILE.has(mode));
  if (odd) return `not a regular file (mode ${odd}): ${UNPROVEN}`;
  if (status === 'M' && oldMode !== newMode) return `mode changed from ${oldMode} to ${newMode}: ${UNPROVEN}`;
  return undefined;
}

/**
 * What the proof makes of one change before reading it.
 * @param {{status: string, path: string, oldMode: string, newMode: string}} change - The change, as git gives it.
 * @param {{covers: (path: string) => boolean}[]} allows - The rules of the files allowed without comparing.
 * @returns {{document?: string, allowed?: string, problem?: string, compare?: 'code' | 'data' | 'allowance'}} The
 *   verdict.
 */
export function sortChange(change, allows) {
  const words = STATUS_WORDS[change.status] ?? 'changed';
  if (MIGRATION.test(change.path)) return { problem: `${words}: ${NEVER_CHANGES}` };
  const problem = modeProblem(change);
  if (problem) return { problem };
  if (change.path === ALLOWANCE_FILE) return { compare: 'allowance' };
  const kind = kindOf(change.path);
  if (kind === 'document') return { document: change.path };
  if (kind === 'unread' && allows.some((allow) => allow.covers(change.path))) return { allowed: change.path };
  if (kind === 'data' && change.status !== 'M')
    return { problem: `${words}: Markdown that code reads, ${UNPROVEN}` };
  if (kind === 'unread' || change.status !== 'M') return { problem: `${words}: ${UNPROVEN}` };
  return { compare: kind };
}

/** Whether every piece of a view gives its line. */
const givesLines = (view) => view.every((piece) => typeof piece?.line === 'number');

/** Compares a code file's two views; for a file whose lines are pinned, the lines of its pieces too. */
function codeProblem(path, before, after) {
  const views = [before, after].map((text) => codeTokenLinesOf(path, text));
  const differs = firstDifference(views[0], views[1]);
  const pinned = PINNED_LINES.find(({ files }) => files.test(path));
  if (differs !== undefined || pinned === undefined) return differs;
  // WHY: a message that names a file and a line is pinned by a test or read by a person, so code may not move.
  if (!views.every(givesLines)) return `its reader gives no line numbers, and ${pinned.why}: ${UNPROVEN}`;
  const moved = firstMovedLine(views[0], views[1]);
  return moved && `${moved}: ${pinned.why}, ${UNPROVEN}`;
}

/**
 * Compares a changed file's two versions.
 * @param {{path: string, oldId: string, newId: string}} change - The change, as git gives it.
 * @param {'code' | 'data' | 'allowance'} kind - How the file is read.
 * @param {Map<string, Uint8Array>} blobs - The contents of files by their ids; a side where the file is absent has
 *   none.
 * @returns {string | undefined} The problem, or undefined when the versions differ only in comments, or for the
 *   allowance list, when it only shrank.
 */
export function compared({ path, oldId, newId }, kind, blobs) {
  if (kind === 'allowance') {
    const rise = allowanceRise(blobs.get(oldId), blobs.get(newId));
    return rise && `${rise}: ${UNPROVEN}`;
  }
  const [before, after] = [blobs.get(oldId), blobs.get(newId)].map(utf8Text);
  if (before === undefined || after === undefined) return `not valid UTF-8 text: ${UNPROVEN}`;
  try {
    if (kind === 'code') return codeProblem(path, before, after);
    // WHY: one piece per line, so a blank line at the start is text, not the code view's line-break mark.
    const lines = (text) => dataMarkdownView(path, text).split('\n');
    const views = [before, after].map((text) =>
      lines(text).map((line, index) => ({ text: line, line: index + 1 })),
    );
    return firstDifference(views[0], views[1], 'the text its readers use');
  } catch (error) {
    return `its reader failed (${error.message}): ${UNPROVEN}`;
  }
}

/**
 * The `--allow` values made into rules: a leading ./ dropped, a value ending in / covering its folder.
 * @param {string[]} values - The values as given.
 * @returns {{value: string, covers: (path: string) => boolean}[]} One rule per value.
 */
export const allowRules = (values) =>
  values.map((value) => {
    const path = value.replace(/^(?:\.\/)+/, '');
    return { value, covers: (file) => (path.endsWith('/') ? file.startsWith(path) : file === path) };
  });
