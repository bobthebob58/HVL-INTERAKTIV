/**
 * changeVerdicts — what the comment-only proof makes of one changed file: a document to list, a file allowed without
 * comparing, a problem, or two versions to compare, and the comparison itself.
 *
 * Why: the proof passes a change only when each file in it is shown to differ in comments alone. Sorting the changes
 *      and comparing two versions are one job, kept apart from reading git and from the command line (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - A modified file with a reader (./sourceComments.mjs) passes when its code pieces at the base and in HEAD are
 *     equal. In a test fixture (a file in any `fixtures/` folder) each piece must also stay on its line, because a
 *     test may name a fixture's line numbers in what it expects; when the reader gives no line numbers, a changed
 *     fixture fails.
 *   - Markdown that code reads as data (./dataMarkdown.mjs) is compared by the text its readers use. A document that
 *     code under apps/ or packages/ may read (./documentReaders.mjs) fails whatever changed in it, naming that code;
 *     any other document is listed.
 *   - Anything else fails: an added or deleted file (a rename is both), a changed file mode, a symbolic link, a
 *     submodule pointer, a file that is not UTF-8 text, a kind without a reader unless it is allowed.
 * Collaborators: ./sourceComments.mjs, ./dataMarkdown.mjs, ./codeDifference.mjs, ./gitRun.mjs; ../commentOnly.mjs.
 * Tests: tools/doc-lint/test/commentOnly.test.mjs, tools/doc-lint/test/commentOnlyEdges.test.mjs,
 *   tools/doc-lint/test/commentOnlyFixtures.test.mjs, tools/doc-lint/test/commentOnlyReadDocs.test.mjs,
 *   tools/doc-lint/test/commentOnlyData.test.mjs, tools/doc-lint/test/commentOnlyAllow.test.mjs
 */
import { firstDifference, firstMovedLine } from './codeDifference.mjs';
import { dataMarkdownView, markdownRole } from './dataMarkdown.mjs';
import { utf8Text } from './gitRun.mjs';
import { codeTokenLinesOf } from './sourceComments.mjs';

const STATUS_WORDS = { A: 'added', D: 'deleted', M: 'modified', T: 'changed in type' };
const REGULAR_FILE = new Set(['100644', '100755']);
const SPECIAL_FILE = { 120000: 'a symbolic link', 160000: 'a submodule pointer' };
const ABSENT = '000000';
const FIXTURE = /(?:^|\/)fixtures\//;
const UNPROVEN = 'not proven to be comments only';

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

/** Up to two names, and how many more. */
const listed = (names) =>
  names.slice(0, 2).join(', ') + (names.length > 2 ? ` and ${names.length - 2} more` : '');

/**
 * What the proof makes of one change before reading it.
 * @param {{status: string, path: string, oldMode: string, newMode: string}} change - The change, as git gives it.
 * @param {{covers: (path: string) => boolean}[]} allows - The rules of the files allowed without comparing.
 * @param {Map<string, string[]>} readersOf - Each changed document that code may read, with that code.
 * @returns {{document?: string, allowed?: string, problem?: string, compare?: 'code' | 'data'}} The verdict.
 */
export function sortChange(change, allows, readersOf) {
  const problem = modeProblem(change);
  if (problem) return { problem };
  const kind = kindOf(change.path);
  const words = STATUS_WORDS[change.status] ?? 'changed';
  if (kind === 'document') {
    const readers = readersOf.get(change.path);
    return readers
      ? { problem: `${words}: code may read it (${listed(readers)}): ${UNPROVEN}` }
      : { document: change.path };
  }
  if (kind === 'unread' && allows.some((allow) => allow.covers(change.path))) return { allowed: change.path };
  if (kind === 'data' && change.status !== 'M')
    return { problem: `${words}: Markdown that code reads, ${UNPROVEN}` };
  if (kind === 'unread' || change.status !== 'M') return { problem: `${words}: ${UNPROVEN}` };
  return { compare: kind };
}

/** Whether every piece of a view gives its line. */
const givesLines = (view) => view.every((piece) => typeof piece?.line === 'number');

/** Compares a code file's two views; for a fixture, the lines of its pieces too. */
function codeProblem(path, before, after) {
  const views = [before, after].map((text) => codeTokenLinesOf(path, text));
  const differs = firstDifference(views[0], views[1]);
  if (differs !== undefined || !FIXTURE.test(path)) return differs;
  // WHY: a test may expect a fixture's file and line in a message, so a comment may not move its code.
  if (!views.every(givesLines))
    return `its reader gives no line numbers, and a test may pin a fixture's: ${UNPROVEN}`;
  const moved = firstMovedLine(views[0], views[1]);
  return moved && `${moved}: a test may pin the lines of a fixture, ${UNPROVEN}`;
}

/**
 * Compares a modified file's two versions.
 * @param {{path: string, oldId: string, newId: string}} change - The change, as git gives it.
 * @param {'code' | 'data'} kind - How the file is read.
 * @param {Map<string, Uint8Array>} blobs - The contents of files by their ids.
 * @returns {string | undefined} The problem, or undefined when the versions differ only in comments.
 */
export function compared({ path, oldId, newId }, kind, blobs) {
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
