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
 *   - A count above its allowance names the lines the form's matches stand on, each once, at most LINES_SHOWN of them
 *     and then «…» (../lib/buildHistoryAllowance.mjs), so a reader can go straight to them.
 * Collaborators: ../lib/buildHistoryScan.mjs, ../lib/buildHistoryAllowance.mjs, ../lib/buildHistoryAllowanceFile.mjs.
 * Tests: tools/doc-lint/test/buildHistoryCheck.test.mjs, tools/doc-lint/test/buildHistoryProblems.test.mjs,
 *   tools/doc-lint/test/buildHistoryAllowanceFile.test.mjs, tools/doc-lint/test/buildHistoryScan.test.mjs,
 *   tools/doc-lint/test/buildHistoryDocuments.test.mjs, tools/doc-lint/test/buildHistoryDirectives.test.mjs,
 *   tools/doc-lint/test/buildHistorySamples.test.mjs, tools/doc-lint/test/buildHistoryProcedures.test.mjs,
 *   tools/doc-lint/test/docLint.only.test.mjs, tools/doc-lint/test/buildHistoryExports.test.mjs
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { allowanceProblems } from '../lib/buildHistoryAllowance.mjs';
import { readAllowance } from '../lib/buildHistoryAllowanceFile.mjs';
import { ENTRY_PAGES, historyCounts } from '../lib/buildHistoryScan.mjs';

/** The rule in each problem's tag: DOC-016, against build history; DOC-015 asks it of documents among wider rules. */
export const id = 'DOC-016';
/** The check's name, as `--only=` takes it and as each problem's tag shows it. */
export const name = 'build-history';

const SCAN_FILE = 'tools/doc-lint/lib/buildHistoryScan.mjs';

/** A problem for each entry page that does not exist. */
const missingEntryPages = (root) =>
  ENTRY_PAGES.filter((page) => !existsSync(join(root, page))).map((page) => ({
    file: page,
    line: 1,
    message: `is an entry page and no longer exists: restore it or take it off ENTRY_PAGES (${SCAN_FILE})`,
  }));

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
  const problems = allowanceProblems(counts, allowance ?? {}, {
    cleanFiles: ENTRY_PAGES,
    exists: (file) => existsSync(join(root, file)),
    linesOf: (file, form) => found.get(file)?.lines[form] ?? [],
  });
  return [...missingEntryPages(root), ...problems];
}
