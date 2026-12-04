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
 *   - The entry pages (ENTRY_PAGES) hold none. Every other file holds at most its allowance per form in
 *     tools/doc-lint/build-history-allowance.json, and a file below its allowance fails until the list is lowered
 *     (`npm run doc:history-allowance`), so the list only shrinks. A missing list allows nothing.
 *   - A problem names the lines of the form's matches, so a reader can go straight to them.
 * Collaborators: ../lib/buildHistoryScan.mjs, ../lib/buildHistoryAllowance.mjs.
 * Tests: tools/doc-lint/test/buildHistoryCheck.test.mjs
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ALLOWANCE_FILE, allowanceProblems } from '../lib/buildHistoryAllowance.mjs';
import { FORMS } from '../lib/buildHistoryForms.mjs';
import { ENTRY_PAGES, historyCounts } from '../lib/buildHistoryScan.mjs';

export const id = 'DOC-016';
export const name = 'build-history';

const LINES_SHOWN = 12;

/**
 * Reads the allowance list of a tree.
 * @param {string} root - Absolute repository root.
 * @returns {Record<string, Record<string, number>> | null} The list's content, or null when the tree has none.
 */
export function readAllowance(root) {
  const path = join(root, ALLOWANCE_FILE);
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
}

/** The form a problem message is about, found by its label. */
const formOf = (message) => FORMS.find((form) => message.includes(` ${form.label}`))?.id;

/**
 * Checks every scanned file's build history against its allowance.
 * @param {{root: string}} ctx - Repository context.
 * @returns {{file: string, line: number, message: string}[]} Problems found.
 */
export function run({ root }) {
  const found = historyCounts(root);
  const counts = new Map([...found].map(([file, entry]) => [file, entry.counts]));
  const options = { cleanFiles: ENTRY_PAGES, exists: (file) => existsSync(join(root, file)) };
  return allowanceProblems(counts, readAllowance(root) ?? {}, options).map((problem) => {
    const lines = found.get(problem.file)?.lines[formOf(problem.message)] ?? [];
    if (!/its allowance is/.test(problem.message) || lines.length === 0) return problem;
    const shown = lines.slice(0, LINES_SHOWN).join(', ') + (lines.length > LINES_SHOWN ? ', …' : '');
    return { ...problem, line: lines[0], message: `${problem.message}; on lines ${shown}` };
  });
}
