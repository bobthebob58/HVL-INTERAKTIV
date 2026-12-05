/**
 * build-history — code comments and documents carry no build history beyond their allowance, and the entry pages
 * carry none.
 *
 * Why: the people who take the project on did not follow its build. A comment or a page that says who asked for
 *      something, in which session, step or pull request it came, or on which day it was decided, sends them to a
 *      log instead of giving the reason; that history belongs in PROGRESS.md and docs/DECISIONS.md (DOC-015,
 *      DOC-016, D-206).
 * Spec: DOC-015, DOC-016
 * Invariants:
 *   - The forms are those of ../lib/buildHistoryForms.mjs; the files those of ../lib/buildHistoryScan.mjs.
 *   - The entry pages (ENTRY_PAGES) hold none, and each must exist: a renamed or removed entry page is reported, so
 *     the list cannot stop protecting a page without anyone seeing it. Every other file holds at most its allowance
 *     per form in tools/doc-lint/build-history-allowance.json, and a file below its allowance fails until the list
 *     is lowered (`npm run doc:history-allowance`), so the list only shrinks. A missing list allows nothing.
 *   - A list that is not valid JSON, names a key twice, or is not an object of files is the only problem reported, on
 *     the line ../lib/buildHistoryAllowanceFile.mjs names, since no count can be compared with it; it is corrected by
 *     hand (after a merge conflict, the lower count of the two versions is the one to keep).
 *   - A problem names the lines of the form's matches, at most LINES_SHOWN of them and then «…», so a reader can go
 *     straight to them.
 * Collaborators: ../lib/buildHistoryScan.mjs, ../lib/buildHistoryAllowance.mjs, ../lib/buildHistoryAllowanceFile.mjs.
 * Tests: tools/doc-lint/test/buildHistoryCheck.test.mjs, tools/doc-lint/test/buildHistoryProblems.test.mjs,
 *   tools/doc-lint/test/buildHistoryAllowanceFile.test.mjs
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { allowanceProblems } from '../lib/buildHistoryAllowance.mjs';
import { readAllowance } from '../lib/buildHistoryAllowanceFile.mjs';
import { FORMS } from '../lib/buildHistoryForms.mjs';
import { ENTRY_PAGES, historyCounts } from '../lib/buildHistoryScan.mjs';

export const id = 'DOC-016';
export const name = 'build-history';

/** The most lines a problem names before it ends with «…». */
export const LINES_SHOWN = 12;
const SCAN_FILE = 'tools/doc-lint/lib/buildHistoryScan.mjs';

/** A problem for each entry page that does not exist. */
const missingEntryPages = (root) =>
  ENTRY_PAGES.filter((page) => !existsSync(join(root, page))).map((page) => ({
    file: page,
    line: 1,
    message: `is an entry page and no longer exists: restore it or take it off ENTRY_PAGES (${SCAN_FILE})`,
  }));

/** The form a problem message is about, found by its label. */
const formOf = (message) => FORMS.find((form) => message.includes(` ${form.label}`))?.id;

/**
 * Checks every scanned file's build history against its allowance.
 * @param {{root: string}} ctx - Repository context.
 * @returns {{file: string, line: number, message: string}[]} Problems found.
 */
export function run({ root }) {
  const { allowance, problem: listFault } = readAllowance(root);
  if (listFault) return [listFault];
  const found = historyCounts(root);
  const counts = new Map([...found].map(([file, entry]) => [file, entry.counts]));
  const options = { cleanFiles: ENTRY_PAGES, exists: (file) => existsSync(join(root, file)) };
  const problems = allowanceProblems(counts, allowance ?? {}, options).map((problem) => {
    const lines = found.get(problem.file)?.lines[formOf(problem.message)] ?? [];
    if (!/its allowance is/.test(problem.message) || lines.length === 0) return problem;
    const shown = lines.slice(0, LINES_SHOWN).join(', ') + (lines.length > LINES_SHOWN ? ', …' : '');
    return { ...problem, line: lines[0], message: `${problem.message}; on lines ${shown}` };
  });
  return [...missingEntryPages(root), ...problems];
}
